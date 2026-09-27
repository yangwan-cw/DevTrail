use axum::{
    Json, Router,
    extract::State,
    http::StatusCode,
    response::{IntoResponse, Response},
    routing::{get, post},
};
use serde::{Deserialize, Serialize};
use std::{
    env,
    path::{Path, PathBuf},
    process::Stdio,
    sync::Arc,
    time::Instant,
};
use thiserror::Error;
use tokio::{
    fs,
    io::{AsyncRead, AsyncReadExt, AsyncWriteExt},
    net::TcpListener,
    process::Command,
    time::{Duration, timeout},
};
use tracing::{error, info};
use uuid::Uuid;

const DEFAULT_PORT: u16 = 8090;
const DEFAULT_TIMEOUT_MS: u64 = 3_000;
const MAX_TIMEOUT_MS: u64 = 10_000;
const MAX_CODE_BYTES: usize = 64 * 1024;
const MAX_STDIN_BYTES: usize = 16 * 1024;
const MAX_OUTPUT_BYTES: usize = 64 * 1024;

#[derive(Clone)]
struct AppState {
    workspace_root: Arc<PathBuf>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ExecuteRequest {
    language: Language,
    code: String,
    #[serde(default)]
    stdin: String,
    timeout_ms: Option<u64>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "lowercase")]
enum Language {
    Bash,
    Javascript,
    Python,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct ExecuteResponse {
    execution_id: Uuid,
    status: ExecutionStatus,
    exit_code: Option<i32>,
    stdout: String,
    stderr: String,
    duration_ms: u128,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "lowercase")]
enum ExecutionStatus {
    Success,
    Failed,
    Timeout,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct HealthResponse {
    status: &'static str,
    service: &'static str,
}

#[derive(Debug, Serialize)]
struct ErrorResponse {
    error: String,
}

#[derive(Debug, Error)]
enum SandboxError {
    #[error("code is required")]
    EmptyCode,
    #[error("code is too large, max {MAX_CODE_BYTES} bytes")]
    CodeTooLarge,
    #[error("stdin is too large, max {MAX_STDIN_BYTES} bytes")]
    StdinTooLarge,
    #[error("failed to create execution workspace")]
    WorkspaceCreate,
    #[error("failed to prepare execution file")]
    FilePrepare,
    #[error("failed to start runner")]
    RunnerStart,
    #[error("failed to write stdin")]
    StdinWrite,
    #[error("failed to collect runner output")]
    OutputCollect,
}

impl IntoResponse for SandboxError {
    fn into_response(self) -> Response {
        let status = match self {
            SandboxError::EmptyCode | SandboxError::CodeTooLarge | SandboxError::StdinTooLarge => {
                StatusCode::BAD_REQUEST
            }
            _ => StatusCode::INTERNAL_SERVER_ERROR,
        };

        (
            status,
            Json(ErrorResponse {
                error: self.to_string(),
            }),
        )
            .into_response()
    }
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();

    let port = env::var("PORT")
        .ok()
        .and_then(|value| value.parse::<u16>().ok())
        .unwrap_or(DEFAULT_PORT);
    let workspace_root = env::temp_dir().join("devtrail-sandbox");
    let state = AppState {
        workspace_root: Arc::new(workspace_root),
    };

    let app = Router::new()
        .route("/apis/health", get(health))
        .route("/apis/execute", post(execute))
        .with_state(state);

    let host = env::var("HOST").unwrap_or_else(|_| "127.0.0.1".to_string());
    let addr = format!("{host}:{port}");
    let listener = TcpListener::bind(&addr)
        .await
        .expect("failed to bind sandbox server");

    info!("sandbox service listening on {addr}");
    axum::serve(listener, app)
        .await
        .expect("sandbox server stopped unexpectedly");
}

async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        service: "sandbox",
    })
}

async fn execute(
    State(state): State<AppState>,
    Json(request): Json<ExecuteRequest>,
) -> Result<Json<ExecuteResponse>, SandboxError> {
    validate_request(&request)?;

    let execution_id = Uuid::new_v4();
    let execution_dir = state.workspace_root.join(execution_id.to_string());
    fs::create_dir_all(&execution_dir).await.map_err(|err| {
        error!(?err, "failed to create execution workspace");
        SandboxError::WorkspaceCreate
    })?;

    let result = run_in_workspace(execution_id, &execution_dir, request).await;

    if let Err(err) = fs::remove_dir_all(&execution_dir).await {
        error!(?err, ?execution_id, "failed to remove execution workspace");
    }

    result.map(Json)
}

fn validate_request(request: &ExecuteRequest) -> Result<(), SandboxError> {
    if request.code.trim().is_empty() {
        return Err(SandboxError::EmptyCode);
    }

    if request.code.len() > MAX_CODE_BYTES {
        return Err(SandboxError::CodeTooLarge);
    }

    if request.stdin.len() > MAX_STDIN_BYTES {
        return Err(SandboxError::StdinTooLarge);
    }

    Ok(())
}

async fn run_in_workspace(
    execution_id: Uuid,
    execution_dir: &Path,
    request: ExecuteRequest,
) -> Result<ExecuteResponse, SandboxError> {
    let timeout_ms = request
        .timeout_ms
        .unwrap_or(DEFAULT_TIMEOUT_MS)
        .min(MAX_TIMEOUT_MS);
    let runner = prepare_runner(execution_dir, &request).await?;
    let started_at = Instant::now();

    let mut child = Command::new(runner.program)
        .args(runner.args)
        .current_dir(execution_dir)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .map_err(|err| {
            error!(?err, ?execution_id, "failed to start runner");
            SandboxError::RunnerStart
        })?;

    if let Some(mut stdin) = child.stdin.take() {
        stdin
            .write_all(request.stdin.as_bytes())
            .await
            .map_err(|err| {
                error!(?err, ?execution_id, "failed to write stdin");
                SandboxError::StdinWrite
            })?;
    }

    let mut stdout = child.stdout.take().ok_or(SandboxError::OutputCollect)?;
    let mut stderr = child.stderr.take().ok_or(SandboxError::OutputCollect)?;

    let stdout_task = tokio::spawn(async move { read_limited(&mut stdout).await });
    let stderr_task = tokio::spawn(async move { read_limited(&mut stderr).await });

    let wait_result = timeout(Duration::from_millis(timeout_ms), child.wait()).await;
    let (status, exit_code) = match wait_result {
        Ok(Ok(status)) if status.success() => (ExecutionStatus::Success, status.code()),
        Ok(Ok(status)) => (ExecutionStatus::Failed, status.code()),
        Ok(Err(err)) => {
            error!(?err, ?execution_id, "failed to wait runner");
            return Err(SandboxError::OutputCollect);
        }
        Err(_) => {
            if let Err(err) = child.kill().await {
                error!(?err, ?execution_id, "failed to kill timed out runner");
            }
            (ExecutionStatus::Timeout, None)
        }
    };

    let stdout = stdout_task
        .await
        .map_err(|_| SandboxError::OutputCollect)?
        .map_err(|_| SandboxError::OutputCollect)?;
    let stderr = stderr_task
        .await
        .map_err(|_| SandboxError::OutputCollect)?
        .map_err(|_| SandboxError::OutputCollect)?;

    Ok(ExecuteResponse {
        execution_id,
        status,
        exit_code,
        stdout,
        stderr,
        duration_ms: started_at.elapsed().as_millis(),
    })
}

struct Runner {
    program: &'static str,
    args: Vec<String>,
}

async fn prepare_runner(
    execution_dir: &Path,
    request: &ExecuteRequest,
) -> Result<Runner, SandboxError> {
    match request.language {
        Language::Bash => {
            let file = execution_dir.join("main.sh");
            fs::write(&file, &request.code).await.map_err(|err| {
                error!(?err, "failed to write bash file");
                SandboxError::FilePrepare
            })?;

            Ok(Runner {
                program: "bash",
                args: vec![file_name(&file)],
            })
        }
        Language::Javascript => {
            let file = execution_dir.join("main.js");
            fs::write(&file, &request.code).await.map_err(|err| {
                error!(?err, "failed to write javascript file");
                SandboxError::FilePrepare
            })?;

            Ok(Runner {
                program: "node",
                args: vec![file_name(&file)],
            })
        }
        Language::Python => {
            let file = execution_dir.join("main.py");
            fs::write(&file, &request.code).await.map_err(|err| {
                error!(?err, "failed to write python file");
                SandboxError::FilePrepare
            })?;

            Ok(Runner {
                program: "python3",
                args: vec![file_name(&file)],
            })
        }
    }
}

fn file_name(path: &Path) -> String {
    path.file_name()
        .expect("execution file must have a filename")
        .to_string_lossy()
        .to_string()
}

async fn read_limited<R>(reader: &mut R) -> std::io::Result<String>
where
    R: AsyncRead + Unpin,
{
    let mut buffer = Vec::new();
    let mut chunk = [0; 4096];

    loop {
        let read = reader.read(&mut chunk).await?;
        if read == 0 {
            break;
        }

        if buffer.len() < MAX_OUTPUT_BYTES {
            let remaining = MAX_OUTPUT_BYTES - buffer.len();
            buffer.extend_from_slice(&chunk[..read.min(remaining)]);
        }
    }

    Ok(String::from_utf8_lossy(&buffer).to_string())
}
