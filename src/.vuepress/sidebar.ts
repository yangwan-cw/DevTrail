import { sidebar } from "vuepress-theme-hope";

// 产品与团队共享侧边栏，切换页面时保留两个栏目入口。
const productTeamSidebar = [
    { text: "产品说", link: "/product/" },
    { text: "团队乐", link: "/team/" },
];

export default sidebar({
    "/": false,
    "/about/": false,
    "/login/": false,
    "/source/": [
        {
            text: "操作系统内核",
            collapsible: true,
            children: [
                { text: "xv6", link: "xv6" },
                { text: "MINIX 3", link: "minix" },
                { text: "Linux Kernel", link: "linux-kernel" },
            ],
        },
        {
            text: "Spring Framework",
            prefix: "spring/",
            collapsible: true,
            expanded: true,
            children: [
                "IoC",
                "cors",
            ],
        },
        { text: "Spring Boot", link: "spring-boot" },
        { text: "MyBatis", link: "mybatis" },
        { text: "Netty", link: "netty" },
        { text: "Nginx", link: "nginx" },
        { text: "Redis", link: "redis" },
        { text: "Kafka", link: "kafka" },
        { text: "Nacos", link: "nacos" },
        { text: "etcd", link: "etcd" },
        { text: "Gin", link: "gin" },
        { text: "Asynq", link: "asynq" },
        { text: "Temporal", link: "temporal" },
        {
            text: "Dify",
            collapsible: true,
            expanded: true,
            children: [
                { text: "总览", link: "dify" },
                { text: "读源码的第一步", link: "dify/first-step" },
            ],
        },
        { text: "Docker Moby", link: "docker-moby" },
        { text: "Kubernetes", link: "kubernetes" },
        { text: "Tokio", link: "tokio" },
        { text: "Tauri", link: "tauri" },
    ],
    "/articles/": [
        {
            text: "前端",
            prefix: "frontend/",
            collapsible: true,
            expanded: false,
            children: [
                "it-career-growth",
                { text: "前端-重新认识", link: "rediscover-frontend" },
                { text: "前端-我准备怎样重新学习前端", link: "relearn-frontend" },
                { text: "前端-浏览器知识", link: "browser" },
                { text: "前端-HTML基础", link: "html" },
                { text: "前端-HTML进阶", link: "html-advanced" },
                { text: "前端-Css-基础语法", link: "css" },
                { text: "前端-Css-文字与选择器", link: "css-text-selectors" },
                { text: "前端-Css-层叠优先级与继承", link: "css-cascade-box" },
                { text: "前端-Css-盒模型与尺寸计算", link: "css-box-sizing" },
                { text: "前端-Css-显示类型与普通文档流", link: "css-normal-flow" },
                { text: "前端-Css-外边距折叠", link: "css-margin-collapse" },
                { text: "前端-Css-间距与背景", link: "css-spacing-background" },
                { text: "前端-Css-列表表格与表单", link: "css-lists-forms-tables" },
                { text: "前端-Css-结构选择器与资源", link: "css-structure-fonts-position" },
                { text: "前端-Css-定位与浮动", link: "css-position-float" },
                { text: "前端-Css-定位与包含块", link: "css-containing-block" },
                { text: "前端-Css-层叠上下文与z-index", link: "css-stacking-context" },
                { text: "前端-Css-Flex布局", link: "css-flex-projects" },
                { text: "前端-Css-Grid布局", link: "css-grid" },
                { text: "前端-Css-响应式与单位", link: "css-responsive" },
                { text: "前端-Css-变换与动画", link: "css-transform-animation" },
                { text: "前端-Css-函数与响应式", link: "css-functions-bfc-media" },
                { text: "前端-Css-单位与预处理器", link: "css-units-less-viewport" },
                { text: "前端-Css-移动适配与Grid", link: "css-mobile-grid-project" },
                { text: "前端-JavaScript-基础语法与运行环境", link: "javascript-runtime" },
                { text: "前端-JavaScript-数据类型与数值边界", link: "javascript-types" },
                { text: "前端-JavaScript-类型转换与运算符", link: "javascript-coercion" },
                { text: "前端-JavaScript-分支循环与算法思维", link: "javascript-control-flow" },
                { text: "前端-JavaScript-函数参数递归与回调", link: "javascript-functions" },
                { text: "前端-JavaScript-作用域闭包与循环绑定", link: "javascript-scope" },
                { text: "前端-JavaScript-对象引用与数据建模", link: "javascript-objects" },
                { text: "前端-JavaScript-this与对象创建", link: "javascript-this-constructor" },
                { text: "前端-JavaScript-包装类型与内置工具", link: "javascript-builtins" },
                { text: "前端-JavaScript-数组与高阶函数", link: "javascript-arrays" },
                { text: "前端-JavaScript-日期时间与倒计时", link: "javascript-date" },
                { text: "前端-JavaScript-DOM节点模型与查询", link: "javascript-dom-query" },
                { text: "前端-JavaScript-DOM属性与表单", link: "javascript-dom-attributes" },
                { text: "前端-JavaScript-DOM变更与几何", link: "javascript-dom-mutation" },
                { text: "前端-JavaScript-事件流与事件委托", link: "javascript-events" },
                { text: "前端-JavaScript-鼠标键盘与加载", link: "javascript-browser-events" },
                { text: "前端-JavaScript-定时器与生命周期", link: "javascript-timers" },
                { text: "前端-JavaScript-BOM与JSON数据边界", link: "javascript-bom-json" },
                { text: "前端-JavaScript-购物车与条件筛选", link: "javascript-cart-filter" },
                { text: "前端-JavaScript-轮播与交互状态设计", link: "javascript-carousel" },
                { text: "前端-JavaScript-高级知识主线", link: "javascript-advanced" },
                { text: "前端-JavaScript-作用域与闭包深入", link: "javascript-advanced-scope" },
                { text: "前端-JavaScript-this绑定与调用适配", link: "javascript-advanced-this" },
                { text: "前端-JavaScript-执行上下文与词法环境", link: "javascript-advanced-execution" },
                { text: "前端-JavaScript-变量提升与暂时性死区", link: "javascript-advanced-hoisting" },
                { text: "前端-JavaScript-内存与垃圾回收", link: "javascript-advanced-memory" },
                { text: "前端-JavaScript-纯函数柯里化与组合", link: "javascript-advanced-functional" },
                { text: "前端-JavaScript-属性描述符与对象约束", link: "javascript-advanced-descriptors" },
                { text: "前端-JavaScript-原型查找与继承设计", link: "javascript-advanced-prototypes" },
                { text: "前端-JavaScript-class继承与super", link: "javascript-advanced-classes" },
                { text: "前端-JavaScript-现代语法与数据边界", link: "javascript-advanced-modern-syntax" },
                { text: "前端-JavaScript-类型转换与相等比较", link: "javascript-advanced-coercion" },
                { text: "前端-JavaScript-模块机制与实时绑定", link: "javascript-advanced-modules" },
                { text: "前端-JavaScript-SetMap与弱引用集合", link: "javascript-advanced-collections" },
                { text: "前端-JavaScript-ProxyReflect与接收者", link: "javascript-advanced-proxy" },
                { text: "前端-JavaScript-Promise状态与链式传播", link: "javascript-advanced-promises" },
                { text: "前端-JavaScript-Promise并发与失败策略", link: "javascript-advanced-promise-composition" },
                { text: "前端-JavaScript-迭代协议与生成器", link: "javascript-advanced-iterators" },
                { text: "前端-JavaScript-async与await控制流", link: "javascript-advanced-async" },
                { text: "前端-JavaScript-事件循环与微任务", link: "javascript-advanced-event-loop" },
                { text: "前端-JavaScript-事件传播与委托深入", link: "javascript-advanced-events" },
                { text: "前端-JavaScript-DOM操作与渲染时机", link: "javascript-advanced-dom-render" },
                { text: "前端-JavaScript-请求竞态与取消", link: "javascript-advanced-request-races" },
                { text: "前端-JavaScript-WebStorage与缓存", link: "javascript-advanced-storage" },
                { text: "前端-JavaScript-正则匹配与结构提取", link: "javascript-advanced-regexp" },
                { text: "前端-JavaScript-防抖节流与生命周期", link: "javascript-advanced-debounce" },
                { text: "前端-JavaScript-深拷贝与对象图", link: "javascript-advanced-clone" },
                { text: "前端-JavaScript-事件总线与订阅清理", link: "javascript-advanced-event-bus" },
                { text: "前端-JavaScript-HTTP语义与XHR", link: "javascript-advanced-http-xhr" },
                { text: "前端-JavaScript-Fetch响应与取消", link: "javascript-advanced-fetch" },
                { text: "前端-工程化-知识主线", link: "node-webpack" },
                { text: "前端-Node-运行环境与架构", link: "node-runtime" },
                { text: "前端-Node-命令行与路径", link: "node-cli-path" },
                { text: "前端-Node-CommonJS机制", link: "node-commonjs" },
                { text: "前端-Node-ES模块工程实践", link: "node-esm" },
                { text: "前端-Node-npm依赖与脚本", link: "node-npm" },
                { text: "前端-Node-pnpm与链接原理", link: "node-pnpm" },
                { text: "前端-Node-包接口与发布", link: "node-package" },
                { text: "前端-Webpack-入口与依赖图", link: "webpack-basics" },
                { text: "前端-Webpack-Loader转换链", link: "webpack-loaders" },
                { text: "前端-Webpack-资源与部署路径", link: "webpack-assets" },
                { text: "前端-Webpack-Babel与Vue编译", link: "webpack-babel-vue" },
                { text: "前端-Webpack-插件与模式", link: "webpack-plugins" },
                { text: "前端-Webpack-开发服务与HMR", link: "webpack-devserver" },
                { text: "前端-Webpack-开发与生产配置", link: "webpack-environments" },
                { text: "前端-Git-工作区与暂存区", link: "git-basics" },
                { text: "前端-Git-撤销与恢复", link: "git-undo" },
                { text: "前端-Git-远程协作与认证", link: "git-remotes" },
                { text: "前端-Git-分支与整合", link: "git-branches" },
                { text: "前端-Git-对象与标签", link: "git-objects-tags" },
                { text: "前端-Vue3-知识主线", link: "vue3" },
                { text: "前端-Vue3-声明式界面与应用入口", link: "vue3-start" },
                { text: "前端-Vue3-模板语法与绑定", link: "vue3-template" },
                { text: "前端-Vue3-事件与条件渲染", link: "vue3-events-conditions" },
                { text: "前端-Vue3-列表与key", link: "vue3-lists" },
                { text: "前端-Vue3-computed与派生状态", link: "vue3-computed" },
                { text: "前端-Vue3-watch与副作用清理", link: "vue3-watch" },
                { text: "前端-Vue3-表单与v-model", link: "vue3-forms" },
                { text: "前端-Vue3-购物车状态设计", link: "vue3-cart" },
                { text: "前端-Vue3-单文件组件与工程入口", link: "vue3-components" },
                { text: "前端-Vue3-Props与自定义事件", link: "vue3-props-events" },
                { text: "前端-Vue3-插槽与作用域", link: "vue3-slots" },
                { text: "前端-Vue3-跨层通信与依赖边界", link: "vue3-provide" },
                { text: "前端-Vue3-生命周期与模板Ref", link: "vue3-lifecycle" },
                { text: "前端-Vue3-动态组件与KeepAlive", link: "vue3-keepalive" },
                { text: "前端-Vue3-ref与reactive", link: "vue3-reactivity" },
                { text: "前端-Vue3-Composition API与组合函数", link: "vue3-composables" },
                { text: "前端-Vue3-Vue Router基础", link: "vue3-router" },
                { text: "前端-Vue3-守卫与动态路由", link: "vue3-router-guards" },
                { text: "前端-Vue3-Vuex状态管理", link: "vue3-vuex" },
                { text: "前端-Vue3-Pinia状态管理", link: "vue3-pinia" },
                { text: "前端-Vue3-Axios请求分层", link: "vue3-axios" },
                { text: "前端-Vue3-项目分层与组件库接入", link: "vue3-project-structure" },
                { text: "前端-Vue3-城市与日期状态", link: "vue3-search-state" },
                { text: "前端-Vue3-分页加载状态机", link: "vue3-pagination" },
                { text: "前端-Vue3-详情与滚动联动", link: "vue3-detail-scroll" },
                { text: "前端-Vue3-指令Teleport与插件", link: "vue3-directives" },
                { text: "前端-Vue3-Render函数与JSX", link: "vue3-render" },
                { text: "前端-Vue3-Transition与列表动画", link: "vue3-transitions" },
                { text: "前端-Vue3-响应式原理与依赖清理", link: "vue3-reactivity-principles" },
                { text: "前端-Vue3-移动适配与部署验收", link: "vue3-deployment" },
            ],
        },
        {
            text: "Figma",
            prefix: "figma/",
            collapsible: true,
            expanded: false,
            children: [

                "b-end-design/what-is-b-end",
                "b-end-design/b-end-process",
                "b-end-design/b-end-product-manager",
                "b-end-design/ux-designer",
                "b-end-design/b-end-experience-designer",
                "b-end-design/b-end-size",
            ],
        },
        {
            text: "微服务实践",
            prefix: "microservices-practice/",
            collapsible: true,
            expanded: false,
            children: [
                "",
                { text: "Spring Boot 基础", link: "chapter-02-spring-boot-basics" },
                { text: "微服务的拆分与编写", link: "chapter-03-service-splitting" },
                { text: "Spring Cloud Alibaba 介绍", link: "chapter-04-spring-cloud-alibaba" },
                { text: "服务发现 Nacos", link: "chapter-05-nacos-discovery" },
                { text: "实现负载均衡 Ribbon", link: "chapter-06-ribbon-load-balancing" },
                { text: "声明式 HTTP 客户端 Feign", link: "chapter-07-feign-client" },
                { text: "服务容错 Sentinel", link: "chapter-08-sentinel" },
                { text: "消息驱动 RocketMQ", link: "chapter-09-rocketmq" },
                { text: "API 网关 Spring Cloud Gateway", link: "chapter-10-gateway" },
                { text: "用户认证与授权", link: "chapter-11-authentication-authorization" },
                { text: "配置管理 Nacos", link: "chapter-12-nacos-config" },
                { text: "调用链监控 Sleuth", link: "chapter-13-sleuth-tracing" },
                { text: "业务功能完善", link: "chapter-14-business-completion" },
                { text: "既有代码优化与改善", link: "chapter-15-code-optimization" },
                { text: "多维度微服务监控", link: "chapter-16-observability" },
                { text: "融合异构微服务", link: "chapter-17-heterogeneous-services" },
                { text: "课程总结", link: "chapter-18-summary" },
            ],
        },
        {
            text: "Rea Ai",
            prefix: "rea/",
            collapsible: true,
            expanded: false,
            children: [
                { text: "Rea 是什么", link: "whatRea" }
            ],
        },
        {
            text: "Rust",
            prefix: "rust/",
            collapsible: true,
            expanded: false,
            children: [
                { text: "Rust-变量", link: "variables" },
                { text: "Rust-数据类型", link: "data-types" },
            ],
        },
        {
            text: "Ghostty + Nvim 配置",
            prefix: "ghostty-nvim/",
            collapsible: true,
            expanded: false,
            children: [
                { text: "概述", link: "" },
                { text: "Ghostty 的安装", link: "ghostty-install" },
                { text: "Zsh", link: "zsh" },
                { text: "Starship", link: "starship" },
                { text: "Nerd Fonts", link: "nerd-fonts" },
                { text: "Desert", link: "desert" },
                { text: "终端增强工具", link: "terminal-tools" },
                { text: "Neovim 与 Lua", link: "neovim-lua" },
                { text: "Nvim 的基础配置", link: "neovim-basics" },
                { text: "安装 lazy.nvim 和主题", link: "neovim-lazy-theme" },
                { text: "Snacks Dashboard 启动页", link: "neovim-dashboard" },
                { text: "lualine.nvim 状态栏", link: "neovim-lualine" },
                { text: "neo-tree.nvim 文件侧边栏", link: "neovim-neo-tree" },
                { text: "oil.nvim 目录编辑器", link: "neovim-oil" },
                { text: "Snacks Picker 搜索与导航", link: "neovim-snacks-picker" },
                { text: "flash.nvim 快速跳转", link: "neovim-flash" },
            ],
        },
        {
            text: "IDEA",
            prefix: "IDEA/",
            collapsible: true,
            expanded: false,
            children: [
                "idea-tips",
                "production-debugging",
                "close-port"
            ],
        },
        {
            text: "故障日记",
            prefix: "heisenbug/",
            collapsible: true,
            expanded: false,
            children: [
                "curl-broken",
            ],
        },
        {
            text: "3D",
            prefix: "3d/",
            collapsible: true,
            expanded: false,
            children: [
                "blender/00-入门",
                "blender/01-操作",
                "blender/02-建模操作",
                "blender/03-第一性原理",
                "blender/04-窗口",
                "blender/05-游标和原点",
                "blender/06-坐标系和轴心点",
            ],
        },
    ],
    "/engineering-practice/": [
        {
            "text": "计算机网络",
            "prefix": "computer-network/",
            "collapsible": true,
            "expanded": false,
            "children": [
                {
                    "text": "网络基础理论",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "计算机网络概述",
                            "link": "/engineering-practice/computer-network/fundamentals/network-types.html"
                        },
                        {
                            "text": "网络的发展与组成",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "互联网、内网、外网、专网、VPN、SD-WAN",
                                    "link": "/engineering-practice/computer-network/fundamentals/private-networks.html"
                                },
                                {
                                    "text": "客户端/服务器（C/S）、浏览器/服务器（B/S）",
                                    "link": "/engineering-practice/computer-network/fundamentals/client-server-models.html"
                                },
                                {
                                    "text": "单播、广播、多播、任播",
                                    "link": "/engineering-practice/computer-network/fundamentals/delivery-modes.html"
                                },
                                {
                                    "text": "电路交换、报文交换、分组交换",
                                    "link": "/engineering-practice/computer-network/fundamentals/switching-methods.html"
                                },
                                {
                                    "text": "带宽、吞吐量、时延、抖动、丢包率",
                                    "link": "/engineering-practice/computer-network/fundamentals/performance-metrics.html"
                                },
                                {
                                    "text": "RTT、BDP、MTU、MSS、QoS",
                                    "link": "/engineering-practice/computer-network/fundamentals/rtt-bdp-mtu-mss-qos.html"
                                },
                                {
                                    "text": "网络拓扑：星型、环型、总线、网状",
                                    "link": "/engineering-practice/computer-network/fundamentals/topologies.html"
                                },
                                {
                                    "text": "标准组织：IEEE、IETF、RFC、ISO",
                                    "link": "/engineering-practice/computer-network/fundamentals/standards.html"
                                }
                            ]
                        },
                        {
                            "text": "OSI 七层模型",
                            "link": "/engineering-practice/computer-network/fundamentals/osi-model.html"
                        },
                        {
                            "text": "TCP/IP 四层模型",
                            "link": "/engineering-practice/computer-network/fundamentals/tcp-ip-model.html"
                        },
                        {
                            "text": "数据封装与解封装",
                            "link": "/engineering-practice/computer-network/fundamentals/encapsulation.html"
                        }
                    ]
                },
                {
                    "text": "网络是怎样工作的",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "浏览器生成 HTTP 请求",
                            "link": "/engineering-practice/computer-network/application-layer/overview.html#生成-http-请求消息"
                        },
                        {
                            "text": "IP 地址与子网掩码",
                            "link": "/engineering-practice/computer-network/application-layer/overview.html#简单讲讲-ip"
                        },
                        {
                            "text": "DNS 域名解析",
                            "link": "/engineering-practice/computer-network/application-layer/overview.html#dns-域名解析"
                        },
                        {
                            "text": "委托协议栈收发数据",
                            "link": "/engineering-practice/computer-network/application-layer/overview.html#委托操作系统协议栈发送消息"
                        },
                        {
                            "text": "Socket 网络通信",
                            "link": "/engineering-practice/computer-network/request-flow/sockets.html"
                        },
                        {
                            "text": "TCP 连接的建立，传输，断开",
                            "link": "/engineering-practice/computer-network/request-flow/tcp-lifecycle.html"
                        },
                        {
                            "text": "协议栈与网络包的收发",
                            "link": "/engineering-practice/computer-network/request-flow/protocol-stack.html"
                        },
                        {
                            "text": "IP 与以太网的数据传输",
                            "link": "/engineering-practice/computer-network/request-flow/ip-and-ethernet.html"
                        },
                        {
                            "text": "网卡与网络设备驱动",
                            "link": "/engineering-practice/computer-network/request-flow/nic-drivers.html"
                        },
                        {
                            "text": "交换机与路由器转发",
                            "link": "/engineering-practice/computer-network/request-flow/packet-forwarding.html"
                        },
                        {
                            "text": "服务器接收与响应",
                            "link": "/engineering-practice/computer-network/request-flow/server-response.html"
                        }
                    ]
                },
                {
                    "text": "应用层",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "应用层概述",
                            "link": "/engineering-practice/computer-network/application-layer/overview.html"
                        },
                        {
                            "text": "DNS 域名系统",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "DNS 的作用与体系结构",
                                    "link": "/engineering-practice/computer-network/application-layer/dns/architecture.html"
                                },
                                {
                                    "text": "递归查询与迭代查询",
                                    "link": "/engineering-practice/computer-network/application-layer/dns/resolution.html"
                                },
                                {
                                    "text": "DNS 记录类型",
                                    "link": "/engineering-practice/computer-network/application-layer/dns/records.html"
                                },
                                {
                                    "text": "TTL 与 DNS 缓存",
                                    "link": "/engineering-practice/computer-network/application-layer/dns/ttl-and-cache.html"
                                },
                                {
                                    "text": "DNS 分流与故障排查",
                                    "link": "/engineering-practice/computer-network/application-layer/dns/split-dns-and-troubleshooting.html"
                                }
                            ]
                        },
                        {
                            "text": "HTTP 与 HTTPS",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "URI、URL 与资源定位",
                                    "link": "/engineering-practice/computer-network/application-layer/http/uri-and-url.html"
                                },
                                {
                                    "text": "HTTP 请求与响应消息",
                                    "link": "/engineering-practice/computer-network/application-layer/http/messages.html"
                                },
                                {
                                    "text": "HTTP 请求方法",
                                    "link": "/engineering-practice/computer-network/application-layer/http/methods.html"
                                },
                                {
                                    "text": "HTTP 状态码",
                                    "link": "/engineering-practice/computer-network/application-layer/http/status-codes.html"
                                },
                                {
                                    "text": "HTTP 请求头与响应头",
                                    "link": "/engineering-practice/computer-network/application-layer/http/headers.html"
                                },
                                {
                                    "text": "HTTP 协议的发展与演变",
                                    "link": "/engineering-practice/computer-network/application-layer/http/evolution.html"
                                },
                                {
                                    "text": "Cookie、Session、Token、JWT",
                                    "link": "/engineering-practice/computer-network/application-layer/http/session-management.html"
                                },
                                {
                                    "text": "HTTP 存在的安全问题",
                                    "link": "/engineering-practice/computer-network/application-layer/http/security-risks.html"
                                },
                                {
                                    "text": "加密与数字证书",
                                    "link": "/engineering-practice/computer-network/application-layer/http/encryption-and-certificates.html"
                                },
                                {
                                    "text": "TLS 握手",
                                    "link": "/engineering-practice/computer-network/application-layer/http/tls-handshake.html"
                                },
                                {
                                    "text": "证书链与信任机制",
                                    "link": "/engineering-practice/computer-network/application-layer/http/certificate-chain.html"
                                }
                            ]
                        },
                        {
                            "text": "DHCP 动态主机配置协议",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "DHCP 工作原理",
                                    "link": "/engineering-practice/computer-network/application-layer/dhcp/overview.html"
                                },
                                {
                                    "text": "DORA 流程与租约机制",
                                    "link": "/engineering-practice/computer-network/application-layer/dhcp/dora-and-leases.html"
                                }
                            ]
                        },
                        {
                            "text": "文件传输协议",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "FTP、SFTP、TFTP、SCP",
                                    "link": "/engineering-practice/computer-network/application-layer/file-transfer.html"
                                }
                            ]
                        },
                        {
                            "text": "远程访问协议",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "SSH、Telnet、RDP",
                                    "link": "/engineering-practice/computer-network/application-layer/remote-access.html"
                                }
                            ]
                        },
                        {
                            "text": "电子邮件协议",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "SMTP、POP3、IMAP",
                                    "link": "/engineering-practice/computer-network/application-layer/email.html"
                                }
                            ]
                        },
                        {
                            "text": "网络管理与基础服务",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "NTP、SNMP、Syslog",
                                    "link": "/engineering-practice/computer-network/application-layer/ntp-snmp-syslog.html"
                                }
                            ]
                        },
                        {
                            "text": "应用通信技术",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "WebSocket、SSE",
                                    "link": "/engineering-practice/computer-network/application-layer/websocket-and-sse.html"
                                },
                                {
                                    "text": "gRPC、REST API",
                                    "link": "/engineering-practice/computer-network/application-layer/grpc-and-rest.html"
                                }
                            ]
                        },
                        {
                            "text": "网络文件共享协议",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "NFS、SMB/CIFS",
                                    "link": "/engineering-practice/computer-network/application-layer/network-file-systems.html"
                                },
                                {
                                    "text": "NFSv3、NFSv4 协议区别",
                                    "link": "/engineering-practice/computer-network/storage/nfs-versions.html"
                                },
                                {
                                    "text": "SMB/CIFS、Windows 共享映射",
                                    "link": "/engineering-practice/computer-network/storage/smb-shares.html"
                                },
                                {
                                    "text": "POSIX ACL、NFSv4 ACL、SMB 权限",
                                    "link": "/engineering-practice/computer-network/storage/access-control.html"
                                },
                                {
                                    "text": "NFS 挂载参数与超时",
                                    "link": "/engineering-practice/computer-network/storage/nfs-mount-options.html"
                                },
                                {
                                    "text": "跨 Linux/Windows 文件共享",
                                    "link": "/engineering-practice/computer-network/storage/cross-platform-sharing.html"
                                },
                                {
                                    "text": "TCP 445、NFS 2049 等端口",
                                    "link": "/engineering-practice/computer-network/storage/ports.html"
                                },
                                {
                                    "text": "NAS、SAN、DAS 存储架构",
                                    "link": "/engineering-practice/computer-network/storage/nas-san-das.html"
                                },
                                {
                                    "text": "iSCSI、Fibre Channel、NVMe-oF",
                                    "link": "/engineering-practice/computer-network/storage/block-storage-protocols.html"
                                },
                                {
                                    "text": "吞吐、IOPS、随机读写与时延",
                                    "link": "/engineering-practice/computer-network/storage/iops-and-latency.html"
                                },
                                {
                                    "text": "4K 随机读取和大文件顺序读取区别",
                                    "link": "/engineering-practice/computer-network/storage/random-vs-sequential-io.html"
                                },
                                {
                                    "text": "网络存储并发、缓存和锁",
                                    "link": "/engineering-practice/computer-network/storage/concurrency-and-locking.html"
                                },
                                {
                                    "text": "存储链路故障、权限故障定位",
                                    "link": "/engineering-practice/computer-network/storage/troubleshooting.html"
                                }
                            ]
                        }
                    ]
                },
                {
                    "text": "传输层",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "传输层概述",
                            "link": "/engineering-practice/computer-network/transport-layer/tcp-vs-udp.html"
                        },
                        {
                            "text": "端口与 Socket",
                            "link": "/engineering-practice/computer-network/transport-layer/sockets-and-ports.html"
                        },
                        {
                            "text": "TCP 协议",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "TCP 三次握手、四次挥手",
                                    "link": "/engineering-practice/computer-network/transport-layer/tcp-handshake-and-close.html"
                                },
                                {
                                    "text": "TCP 报文头、序列号、确认号",
                                    "link": "/engineering-practice/computer-network/transport-layer/tcp-header.html"
                                },
                                {
                                    "text": "SYN、ACK、FIN、RST、PSH 标志",
                                    "link": "/engineering-practice/computer-network/transport-layer/tcp-flags.html"
                                },
                                {
                                    "text": "TCP 状态机：LISTEN、ESTABLISHED、TIME_WAIT 等",
                                    "link": "/engineering-practice/computer-network/transport-layer/tcp-states.html"
                                },
                                {
                                    "text": "可靠传输、重传机制、RTO",
                                    "link": "/engineering-practice/computer-network/transport-layer/tcp-retransmission.html"
                                },
                                {
                                    "text": "滑动窗口、流量控制、零窗口",
                                    "link": "/engineering-practice/computer-network/transport-layer/tcp-flow-control.html"
                                },
                                {
                                    "text": "拥塞控制、慢启动、拥塞避免",
                                    "link": "/engineering-practice/computer-network/transport-layer/tcp-congestion-control.html"
                                },
                                {
                                    "text": "快重传、快恢复、SACK",
                                    "link": "/engineering-practice/computer-network/transport-layer/fast-recovery-and-sack.html"
                                },
                                {
                                    "text": "拥塞控制算法 Reno、CUBIC、BBR",
                                    "link": "/engineering-practice/computer-network/transport-layer/reno-cubic-bbr.html"
                                },
                                {
                                    "text": "延迟 ACK、Nagle、TCP Keepalive",
                                    "link": "/engineering-practice/computer-network/transport-layer/delayed-ack-nagle-keepalive.html"
                                },
                                {
                                    "text": "粘包与拆包的应用层边界问题",
                                    "link": "/engineering-practice/computer-network/transport-layer/message-framing.html"
                                }
                            ]
                        },
                        {
                            "text": "UDP 协议",
                            "link": "/engineering-practice/computer-network/transport-layer/udp.html"
                        },
                        {
                            "text": "QUIC 协议",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "QUIC、HTTP/3 基础",
                                    "link": "/engineering-practice/computer-network/transport-layer/quic-and-http3.html"
                                },
                                {
                                    "text": "QUIC、HTTP/3、现代拥塞控制",
                                    "link": "/engineering-practice/computer-network/advanced/quic-congestion-control.html"
                                }
                            ]
                        }
                    ]
                },
                {
                    "text": "网络层与 IP 寻址",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "网络层概述",
                            "link": "/engineering-practice/computer-network/network-layer/overview.html"
                        },
                        {
                            "text": "IPv4",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "IPv4 报文头、TTL、协议号、分片",
                                    "link": "/engineering-practice/computer-network/network-layer/ipv4-header.html"
                                },
                                {
                                    "text": "公网 IP、私网 IP、环回地址、链路本地地址",
                                    "link": "/engineering-practice/computer-network/network-layer/ipv4-address-types.html"
                                }
                            ]
                        },
                        {
                            "text": "IPv6",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "IPv6 地址、前缀、SLAAC、DHCPv6",
                                    "link": "/engineering-practice/computer-network/network-layer/ipv6-addressing.html"
                                },
                                {
                                    "text": "IPv6 ICMPv6、NDP、路由通告 RA",
                                    "link": "/engineering-practice/computer-network/network-layer/icmpv6-and-ndp.html"
                                }
                            ]
                        },
                        {
                            "text": "子网划分与 CIDR",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "IPv4 地址分类和 CIDR 无类别编址",
                                    "link": "/engineering-practice/computer-network/network-layer/cidr.html"
                                },
                                {
                                    "text": "子网掩码、网络地址、广播地址",
                                    "link": "/engineering-practice/computer-network/network-layer/subnet-masks.html"
                                },
                                {
                                    "text": "VLSM、子网划分与地址规划",
                                    "link": "/engineering-practice/computer-network/network-layer/vlsm.html"
                                }
                            ]
                        },
                        {
                            "text": "ICMP",
                            "link": "/engineering-practice/computer-network/network-layer/icmp.html"
                        },
                        {
                            "text": "IP 分片与 MTU",
                            "link": "/engineering-practice/computer-network/availability-and-performance/mtu-black-holes.html"
                        }
                    ]
                },
                {
                    "text": "路由与交换",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "ARP 与邻居发现",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "ARP、ARP 缓存、ARP 欺骗",
                                    "link": "/engineering-practice/computer-network/data-link-layer/arp.html"
                                },
                                {
                                    "text": "ARP 与 IPv6 邻居发现 ND 的区别",
                                    "link": "/engineering-practice/computer-network/network-layer/arp-vs-ndp.html"
                                }
                            ]
                        },
                        {
                            "text": "交换机工作原理",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "MAC 地址与 MAC 学习",
                                    "link": "/engineering-practice/computer-network/data-link-layer/mac-learning.html"
                                },
                                {
                                    "text": "交换机转发表（CAM/FDB）",
                                    "link": "/engineering-practice/computer-network/data-link-layer/forwarding-tables.html"
                                },
                                {
                                    "text": "交换机与集线器区别",
                                    "link": "/engineering-practice/computer-network/data-link-layer/switches-vs-hubs.html"
                                },
                                {
                                    "text": "ACL 与交换机三层转发",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/layer-3-switching.html"
                                },
                                {
                                    "text": "OpenFlow、可编程交换",
                                    "link": "/engineering-practice/computer-network/advanced/openflow.html"
                                }
                            ]
                        },
                        {
                            "text": "路由器工作原理",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "路由器工作原理、转发平面与控制平面",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/router-architecture.html"
                                },
                                {
                                    "text": "VXLAN、EVPN 数据中心网络",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/vxlan-and-evpn.html"
                                },
                                {
                                    "text": "MPLS、标签转发与 VPN",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/mpls.html"
                                },
                                {
                                    "text": "IPsec、GRE、IP-in-IP 隧道",
                                    "link": "/engineering-practice/computer-network/network-layer/ip-tunnels.html"
                                },
                                {
                                    "text": "SDN、控制平面与数据平面分离",
                                    "link": "/engineering-practice/computer-network/advanced/sdn.html"
                                },
                                {
                                    "text": "SD-WAN、零信任网络接入",
                                    "link": "/engineering-practice/computer-network/advanced/sd-wan.html"
                                },
                                {
                                    "text": "数据中心 Spine-Leaf 架构",
                                    "link": "/engineering-practice/computer-network/advanced/spine-leaf.html"
                                },
                                {
                                    "text": "EVPN-VXLAN、云数据中心网络",
                                    "link": "/engineering-practice/computer-network/advanced/evpn-vxlan.html"
                                },
                                {
                                    "text": "多云网络、VPC、VNet、私网互联",
                                    "link": "/engineering-practice/computer-network/advanced/multi-cloud.html"
                                }
                            ]
                        },
                        {
                            "text": "路由表",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "默认网关、路由表、最长前缀匹配",
                                    "link": "/engineering-practice/computer-network/network-layer/longest-prefix-match.html"
                                },
                                {
                                    "text": "静态路由、默认路由、策略路由",
                                    "link": "/engineering-practice/computer-network/network-layer/static-and-policy-routing.html"
                                },
                                {
                                    "text": "VRF、PBR、ECMP",
                                    "link": "/engineering-practice/computer-network/network-layer/vrf-pbr-ecmp.html"
                                },
                                {
                                    "text": "直连路由、静态路由、动态路由",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/route-types.html"
                                },
                                {
                                    "text": "ECMP 等价多路径",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/ecmp.html"
                                }
                            ]
                        },
                        {
                            "text": "路由协议",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "RIP 距离矢量路由协议",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/rip.html"
                                },
                                {
                                    "text": "OSPF 链路状态、Area、LSA、邻接关系",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/ospf.html"
                                },
                                {
                                    "text": "IS-IS 路由协议",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/is-is.html"
                                },
                                {
                                    "text": "BGP、AS、eBGP、iBGP、路由属性",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/bgp.html"
                                },
                                {
                                    "text": "路由收敛、路由重分发、路由汇总",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/route-convergence.html"
                                },
                                {
                                    "text": "路由环路及其防范",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/routing-loops.html"
                                },
                                {
                                    "text": "BFD 快速故障检测",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/bfd.html"
                                },
                                {
                                    "text": "VRRP 虚拟网关冗余",
                                    "link": "/engineering-practice/computer-network/routing-and-switching/vrrp.html"
                                },
                                {
                                    "text": "Anycast、全球流量调度",
                                    "link": "/engineering-practice/computer-network/advanced/anycast.html"
                                },
                                {
                                    "text": "BGP 路由策略和互联网自治系统",
                                    "link": "/engineering-practice/computer-network/advanced/bgp-policy.html"
                                }
                            ]
                        },
                        {
                            "text": "VLAN",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "VLAN、802.1Q Tag、Access/Trunk",
                                    "link": "/engineering-practice/computer-network/data-link-layer/vlan.html"
                                },
                                {
                                    "text": "Native VLAN、QinQ",
                                    "link": "/engineering-practice/computer-network/data-link-layer/native-vlan-and-qinq.html"
                                }
                            ]
                        },
                        {
                            "text": "NAT",
                            "link": "/engineering-practice/computer-network/network-layer/nat.html"
                        }
                    ]
                },
                {
                    "text": "数据链路层",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "以太网帧结构、以太类型 EtherType",
                            "link": "/engineering-practice/computer-network/data-link-layer/ethernet-frames.html"
                        },
                        {
                            "text": "碰撞域与广播域",
                            "link": "/engineering-practice/computer-network/data-link-layer/collision-and-broadcast-domains.html"
                        },
                        {
                            "text": "CRC 校验与差错检测",
                            "link": "/engineering-practice/computer-network/data-link-layer/crc.html"
                        },
                        {
                            "text": "STP、RSTP、MSTP 环路防护",
                            "link": "/engineering-practice/computer-network/data-link-layer/spanning-tree.html"
                        },
                        {
                            "text": "LACP、Bonding、链路聚合",
                            "link": "/engineering-practice/computer-network/data-link-layer/lacp.html"
                        },
                        {
                            "text": "LLDP、端口镜像 SPAN",
                            "link": "/engineering-practice/computer-network/data-link-layer/lldp-and-port-mirroring.html"
                        },
                        {
                            "text": "802.1X 接入认证",
                            "link": "/engineering-practice/computer-network/data-link-layer/802-1x.html"
                        },
                        {
                            "text": "以太网流控与巨帧 Jumbo Frame",
                            "link": "/engineering-practice/computer-network/data-link-layer/flow-control-and-jumbo-frames.html"
                        },
                        {
                            "text": "链路冗余、双网卡 Bonding",
                            "link": "/engineering-practice/computer-network/availability-and-performance/link-redundancy.html"
                        }
                    ]
                },
                {
                    "text": "物理层",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "比特、波特、码元、信道与频谱",
                            "link": "/engineering-practice/computer-network/physical-layer/bits-and-baud.html"
                        },
                        {
                            "text": "模拟信号与数字信号",
                            "link": "/engineering-practice/computer-network/physical-layer/analog-and-digital-signals.html"
                        },
                        {
                            "text": "单工、半双工、全双工通信",
                            "link": "/engineering-practice/computer-network/physical-layer/duplex-modes.html"
                        },
                        {
                            "text": "双绞线、同轴电缆、单模/多模光纤",
                            "link": "/engineering-practice/computer-network/physical-layer/transmission-media.html"
                        },
                        {
                            "text": "RJ45、SFP、SFP+、QSFP 光模块",
                            "link": "/engineering-practice/computer-network/physical-layer/connectors-and-transceivers.html"
                        },
                        {
                            "text": "网卡、网口速率与自动协商",
                            "link": "/engineering-practice/computer-network/physical-layer/nic-auto-negotiation.html"
                        },
                        {
                            "text": "曼彻斯特编码、线路编码",
                            "link": "/engineering-practice/computer-network/physical-layer/line-coding.html"
                        },
                        {
                            "text": "调制与解调、复用与解复用",
                            "link": "/engineering-practice/computer-network/physical-layer/modulation-and-multiplexing.html"
                        },
                        {
                            "text": "FDM、TDM、WDM、CDM",
                            "link": "/engineering-practice/computer-network/physical-layer/multiplexing-methods.html"
                        },
                        {
                            "text": "奈奎斯特定理、香农定理",
                            "link": "/engineering-practice/computer-network/physical-layer/nyquist-and-shannon.html"
                        },
                        {
                            "text": "误码率、信噪比、链路预算",
                            "link": "/engineering-practice/computer-network/physical-layer/link-budget.html"
                        },
                        {
                            "text": "PoE、链路聚合基础",
                            "link": "/engineering-practice/computer-network/physical-layer/poe-and-link-aggregation.html"
                        }
                    ]
                },
                {
                    "text": "网络安全",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "CIA 机密性、完整性、可用性",
                            "link": "/engineering-practice/computer-network/security/cia-triad.html"
                        },
                        {
                            "text": "对称加密、非对称加密、哈希、数字签名",
                            "link": "/engineering-practice/computer-network/security/cryptography.html"
                        },
                        {
                            "text": "TLS、CA、CSR、X.509 证书",
                            "link": "/engineering-practice/computer-network/security/tls-certificates.html"
                        },
                        {
                            "text": "HTTPS 单向认证和 mTLS 双向认证",
                            "link": "/engineering-practice/computer-network/security/https-and-mtls.html"
                        },
                        {
                            "text": "防火墙、状态检测、ACL、WAF",
                            "link": "/engineering-practice/computer-network/security/firewalls.html"
                        },
                        {
                            "text": "零信任、最小权限原则",
                            "link": "/engineering-practice/computer-network/security/zero-trust.html"
                        },
                        {
                            "text": "VPN、IPsec、WireGuard、SSL VPN",
                            "link": "/engineering-practice/computer-network/security/vpn.html"
                        },
                        {
                            "text": "SSH 密钥认证与主机验证",
                            "link": "/engineering-practice/computer-network/security/ssh-keys.html"
                        },
                        {
                            "text": "身份认证、OAuth 2.0、OIDC、JWT",
                            "link": "/engineering-practice/computer-network/security/oauth-oidc-jwt.html"
                        },
                        {
                            "text": "CORS、CSRF、SSRF、XSS 基础",
                            "link": "/engineering-practice/computer-network/security/web-security.html"
                        },
                        {
                            "text": "DNS 污染、ARP 欺骗、中间人攻击",
                            "link": "/engineering-practice/computer-network/security/spoofing-and-mitm.html"
                        },
                        {
                            "text": "DDoS、SYN Flood、连接耗尽",
                            "link": "/engineering-practice/computer-network/security/ddos.html"
                        },
                        {
                            "text": "端口扫描、暴露面、网络隔离",
                            "link": "/engineering-practice/computer-network/security/attack-surface.html"
                        },
                        {
                            "text": "安全组、NetworkPolicy、微隔离",
                            "link": "/engineering-practice/computer-network/security/microsegmentation.html"
                        },
                        {
                            "text": "证书轮换、密钥管理、审计日志",
                            "link": "/engineering-practice/computer-network/security/key-management.html"
                        }
                    ]
                },
                {
                    "text": "Linux 网络与协议栈",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "ip addr、ip link、ip route、ip rule",
                            "link": "/engineering-practice/computer-network/linux/iproute2.html"
                        },
                        {
                            "text": "curl、wget、openssl s_client",
                            "link": "/engineering-practice/computer-network/linux/curl-wget-openssl.html"
                        },
                        {
                            "text": "dig、nslookup、resolvectl",
                            "link": "/engineering-practice/computer-network/linux/dns-tools.html"
                        },
                        {
                            "text": "ethtool 网卡速率、双工与驱动",
                            "link": "/engineering-practice/computer-network/linux/ethtool.html"
                        },
                        {
                            "text": "nmcli、Netplan、systemd-networkd",
                            "link": "/engineering-practice/computer-network/linux/network-managers.html"
                        },
                        {
                            "text": "iptables、nftables、firewalld、UFW",
                            "link": "/engineering-practice/computer-network/linux/firewalls.html"
                        },
                        {
                            "text": "conntrack 连接跟踪与状态表",
                            "link": "/engineering-practice/computer-network/linux/conntrack.html"
                        },
                        {
                            "text": "Linux Network Namespace、veth、bridge",
                            "link": "/engineering-practice/computer-network/linux/namespaces.html"
                        },
                        {
                            "text": "tun/tap、网桥、Bonding、VLAN",
                            "link": "/engineering-practice/computer-network/linux/virtual-interfaces.html"
                        },
                        {
                            "text": "sysctl 网络内核参数",
                            "link": "/engineering-practice/computer-network/linux/sysctl.html"
                        },
                        {
                            "text": "TCP 队列、backlog、somaxconn、文件描述符",
                            "link": "/engineering-practice/computer-network/linux/tcp-queues.html"
                        },
                        {
                            "text": "网络吞吐与延迟测试 iperf3、fio 的网络存储场景",
                            "link": "/engineering-practice/computer-network/linux/iperf3-and-fio.html"
                        },
                        {
                            "text": "eBPF/XDP 高性能数据平面",
                            "link": "/engineering-practice/computer-network/advanced/ebpf-and-xdp.html"
                        },
                        {
                            "text": "DPDK、用户态网络",
                            "link": "/engineering-practice/computer-network/advanced/dpdk.html"
                        }
                    ]
                },
                {
                    "text": "网络架构与工程实践",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "正向代理与反向代理",
                            "link": "/engineering-practice/computer-network/proxy-and-load-balancing/proxy-types.html"
                        },
                        {
                            "text": "四层与七层负载均衡",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "OSI 四层与七层负载均衡",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/layer-4-vs-layer-7.html"
                                },
                                {
                                    "text": "负载均衡策略、权重、健康检查",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/balancing-strategies.html"
                                },
                                {
                                    "text": "L4/L7 负载均衡、会话保持",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/session-persistence.html"
                                },
                                {
                                    "text": "DNS 负载均衡与 DNS 切换",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/dns-failover.html"
                                },
                                {
                                    "text": "健康检查、摘流、故障转移",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/health-checks.html"
                                }
                            ]
                        },
                        {
                            "text": "Nginx",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "Nginx server、location、upstream",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/configuration.html"
                                },
                                {
                                    "text": "location 精确、前缀、正则匹配优先级",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/location-matching.html"
                                },
                                {
                                    "text": "proxy_pass URI 替换与尾斜杠",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/proxy-pass.html"
                                },
                                {
                                    "text": "Host、X-Real-IP、X-Forwarded-*",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/forwarded-headers.html"
                                },
                                {
                                    "text": "HTTP Keepalive 与连接池",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/keepalive.html"
                                },
                                {
                                    "text": "TLS 终止、TLS 透传、SNI",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/tls.html"
                                },
                                {
                                    "text": "代理超时、连接超时、请求大小",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/timeouts.html"
                                },
                                {
                                    "text": "请求缓冲、响应缓冲、流式转发",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/buffering.html"
                                },
                                {
                                    "text": "WebSocket Upgrade 代理",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/websocket.html"
                                },
                                {
                                    "text": "限流、限连接、熔断与重试策略",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/rate-limits-and-retries.html"
                                },
                                {
                                    "text": "504、502、499、408 等故障定位",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/error-codes.html"
                                },
                                {
                                    "text": "Nginx 日志、请求 ID、灰度发布",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/nginx/logging-and-canary.html"
                                }
                            ]
                        },
                        {
                            "text": "Keepalived 与 VIP",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "VIP 漂移、VRRP、Keepalived",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/vip-failover.html"
                                },
                                {
                                    "text": "ALB、NLB、VIP、HAProxy、Keepalived",
                                    "link": "/engineering-practice/computer-network/proxy-and-load-balancing/load-balancers.html"
                                },
                                {
                                    "text": "单点故障、故障域、冗余设计",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/failure-domains.html"
                                },
                                {
                                    "text": "主动/被动、主动/主动架构",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/active-passive-and-active-active.html"
                                },
                                {
                                    "text": "RTO、RPO 与服务恢复策略",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/recovery-objectives.html"
                                }
                            ]
                        },
                        {
                            "text": "Docker 容器网络",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "容器网络 Namespace 与 veth",
                                    "link": "/engineering-practice/computer-network/container-networking/namespaces-and-veth.html"
                                },
                                {
                                    "text": "Docker bridge、host、none 网络",
                                    "link": "/engineering-practice/computer-network/container-networking/docker-network-modes.html"
                                },
                                {
                                    "text": "容器 SNAT、Masquerade、conntrack",
                                    "link": "/engineering-practice/computer-network/container-networking/snat.html"
                                }
                            ]
                        },
                        {
                            "text": "Kubernetes 网络",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "Pod IP、Node IP、ClusterIP",
                                    "link": "/engineering-practice/computer-network/container-networking/kubernetes-addressing.html"
                                },
                                {
                                    "text": "Kubernetes Service、EndpointSlice",
                                    "link": "/engineering-practice/computer-network/container-networking/services-and-endpointslices.html"
                                },
                                {
                                    "text": "kube-proxy、iptables、IPVS、nftables 模式",
                                    "link": "/engineering-practice/computer-network/container-networking/kube-proxy.html"
                                },
                                {
                                    "text": "CNI 插件架构",
                                    "link": "/engineering-practice/computer-network/container-networking/cni.html"
                                },
                                {
                                    "text": "Calico、Flannel、Cilium",
                                    "link": "/engineering-practice/computer-network/container-networking/calico-flannel-cilium.html"
                                },
                                {
                                    "text": "Overlay、Underlay、VXLAN、BGP",
                                    "link": "/engineering-practice/computer-network/container-networking/overlay-and-underlay.html"
                                },
                                {
                                    "text": "CoreDNS、集群 DNS 与服务发现",
                                    "link": "/engineering-practice/computer-network/container-networking/coredns.html"
                                },
                                {
                                    "text": "Ingress、Ingress Controller、Gateway API",
                                    "link": "/engineering-practice/computer-network/container-networking/ingress-and-gateway.html"
                                },
                                {
                                    "text": "LoadBalancer、NodePort、ExternalName",
                                    "link": "/engineering-practice/computer-network/container-networking/service-types.html"
                                },
                                {
                                    "text": "NetworkPolicy、Pod 网络隔离",
                                    "link": "/engineering-practice/computer-network/container-networking/network-policy.html"
                                },
                                {
                                    "text": "kube-proxy 故障与跨节点通信",
                                    "link": "/engineering-practice/computer-network/container-networking/kube-proxy-troubleshooting.html"
                                },
                                {
                                    "text": "eBPF 网络转发、观测与安全",
                                    "link": "/engineering-practice/computer-network/container-networking/ebpf.html"
                                },
                                {
                                    "text": "Service Mesh、Envoy、mTLS",
                                    "link": "/engineering-practice/computer-network/container-networking/service-mesh.html"
                                },
                                {
                                    "text": "服务网格与东西向流量治理",
                                    "link": "/engineering-practice/computer-network/advanced/east-west-traffic.html"
                                }
                            ]
                        }
                    ]
                },
                {
                    "text": "网络分析与故障排查",
                    "collapsible": true,
                    "expanded": false,
                    "children": [
                        {
                            "text": "Wireshark",
                            "link": "/engineering-practice/computer-network/troubleshooting/wireshark-filters.html"
                        },
                        {
                            "text": "tcpdump",
                            "link": "/engineering-practice/computer-network/linux/packet-capture.html"
                        },
                        {
                            "text": "ping",
                            "link": "/engineering-practice/computer-network/linux/path-diagnostics.html"
                        },
                        {
                            "text": "traceroute",
                            "link": "/engineering-practice/computer-network/troubleshooting/traceroute.html"
                        },
                        {
                            "text": "ss",
                            "link": "/engineering-practice/computer-network/linux/socket-tools.html"
                        },
                        {
                            "text": "网络故障排查实践",
                            "collapsible": true,
                            "expanded": false,
                            "children": [
                                {
                                    "text": "OSI 分层排障法",
                                    "link": "/engineering-practice/computer-network/troubleshooting/osi-method.html"
                                },
                                {
                                    "text": "判断 DNS、TCP、TLS、HTTP 哪层故障",
                                    "link": "/engineering-practice/computer-network/troubleshooting/protocol-isolation.html"
                                },
                                {
                                    "text": "抓取 TCP SYN、ACK、RST、FIN",
                                    "link": "/engineering-practice/computer-network/troubleshooting/tcp-flag-capture.html"
                                },
                                {
                                    "text": "TCP Retransmission、Duplicate ACK",
                                    "link": "/engineering-practice/computer-network/troubleshooting/retransmissions-and-duplicate-acks.html"
                                },
                                {
                                    "text": "Zero Window、Window Full",
                                    "link": "/engineering-practice/computer-network/troubleshooting/tcp-window.html"
                                },
                                {
                                    "text": "TLS Alert 与证书验证失败",
                                    "link": "/engineering-practice/computer-network/troubleshooting/tls-alerts.html"
                                },
                                {
                                    "text": "DNS 解析慢与连接建立慢",
                                    "link": "/engineering-practice/computer-network/troubleshooting/slow-dns-and-connections.html"
                                },
                                {
                                    "text": "三次握手失败、SYN 超时",
                                    "link": "/engineering-practice/computer-network/troubleshooting/syn-timeouts.html"
                                },
                                {
                                    "text": "HTTP 502、503、504 故障链路",
                                    "link": "/engineering-practice/computer-network/troubleshooting/http-gateway-errors.html"
                                },
                                {
                                    "text": "路由不通、回程路由不一致",
                                    "link": "/engineering-practice/computer-network/troubleshooting/asymmetric-routing.html"
                                },
                                {
                                    "text": "NAT、ACL、安全组联合排障",
                                    "link": "/engineering-practice/computer-network/troubleshooting/nat-acl-security-groups.html"
                                },
                                {
                                    "text": "Kubernetes Pod 到 Service 连通性",
                                    "link": "/engineering-practice/computer-network/troubleshooting/pod-to-service.html"
                                },
                                {
                                    "text": "Nginx 到上游后端的代理排障",
                                    "link": "/engineering-practice/computer-network/troubleshooting/nginx-upstream.html"
                                },
                                {
                                    "text": "网络压力测试与性能基线建立",
                                    "link": "/engineering-practice/computer-network/troubleshooting/performance-baselines.html"
                                },
                                {
                                    "text": "端到端请求链路跟踪与日志关联",
                                    "link": "/engineering-practice/computer-network/troubleshooting/request-tracing.html"
                                },
                                {
                                    "text": "高延迟、高丢包、高 RTT 排查",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/latency-and-loss.html"
                                },
                                {
                                    "text": "带宽瓶颈、PPS、小包性能",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/bandwidth-and-pps.html"
                                },
                                {
                                    "text": "TCP 连接池、端口耗尽",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/port-exhaustion.html"
                                },
                                {
                                    "text": "网络 QoS、排队、整形与优先级",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/qos.html"
                                },
                                {
                                    "text": "RDMA、RoCE、InfiniBand 基础",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/rdma.html"
                                },
                                {
                                    "text": "监控指标、SLO、容量规划",
                                    "link": "/engineering-practice/computer-network/availability-and-performance/monitoring-and-capacity.html"
                                },
                                {
                                    "text": "网络遥测、OpenTelemetry、流量可观测",
                                    "link": "/engineering-practice/computer-network/advanced/telemetry.html"
                                },
                                {
                                    "text": "RDMA/RoCE 高性能计算网络",
                                    "link": "/engineering-practice/computer-network/advanced/rdma-and-roce.html"
                                },
                                {
                                    "text": "混沌工程与网络故障注入",
                                    "link": "/engineering-practice/computer-network/advanced/chaos-engineering.html"
                                }
                            ]
                        }
                    ]
                }
            ]
        },
        {
            text: "团队开发流程",
            prefix: "team-development-process/",
            collapsible: true,
            expanded: false,
            children: [
                "traditional-development",
                "traditional-development-testing",
                "agile-theory",
                "extreme-programming",
                "scrum",
                "kanban",
                "tdd",
                "ddd",
            ],
        },
        {
            text: "23 种设计模式",
            prefix: "design-patterns/",
            collapsible: true,
            expanded: false,
            children: [
                "behavioral-chain-of-responsibility",
                "behavioral-command",
                "behavioral-interpreter",
                "behavioral-iterator",
                "behavioral-mediator",
                "behavioral-memento",
                "behavioral-observer",
                "behavioral-state",
                "behavioral-strategy",
                "behavioral-template-method",
                "behavioral-visitor",
                "creational-singleton",
                "creational-factory-method",
                "creational-abstract-factory",
                "creational-builder",
                "creational-prototype",
                "structural-adapter",
                "structural-bridge",
                "structural-composite",
                "structural-decorator",
                "structural-facade",
                "structural-flyweight",
                "structural-proxy",
            ],
        },
        {
            text: "企业认证",
            prefix: "enterprise-auth/",
            collapsible: true,
            expanded: false,
            children: [
                "basic-authentication",
                "session-cookie",
                "token-authentication",
                "api-key",
                "jwt",
                "access-token",
                "refresh-token",
                "bearer-token",
                "personal-access-token",
                "oauth-2",
                "authorization-code",
                "authorization-code-pkce",
                "client-credentials",
                "device-authorization-grant",
                "oauth-refresh-token",
                "openid-connect",
                "saml-2",
                "cas",
                "ldap",
                "kerberos",
                "sso",
                "oidc-sso",
                "saml-sso",
                "cas-sso",
                "enterprise-ldap",
                "active-directory",
                "enterprise-kerberos",
                "wecom",
                "dingtalk",
                "lark",
                "mfa",
                "totp",
                "sms-otp",
                "email-otp",
                "recovery-code",
                "passkey",
                "webauthn",
                "fido2",
                "magic-link",
                "rbac",
                "abac",
                "acl",
                "role-permission",
            ],
        },
    ],
    "/algorithms/": [
        {
            text: "数据结构",
            collapsible: true,
            expanded: true,
            children: [
                "data-structures/adjacency-list",
                "data-structures/reverse-adjacency-list",
                "data-structures/graph",
                "data-structures/dag",
            ],
        },
        {
            text: "算法",
            collapsible: true,
            expanded: true,
            children: [
                "topological-sort",
                "dfs",
                "kahn",
            ],
        },
    ],
    "/projects/": [
        {
            text: "FlowX",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "FlowX-产品文档",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "产品概览", link: "platform-system/flowx" },
                    ],
                },
                {
                    text: "FlowX-技术文档",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "研发设计文档", link: "platform-system/flowx-architecture" },
                    ],
                },
            ],
        },
        { text: "ReleaseX", link: "platform-system/releasex" },
        { text: "RagX", link: "platform-system/rag-knowledge-base" },
        { text: "CodeBoxX", link: "platform-system/codebox" },
        { text: "RemoteX", link: "platform-system/remotex" },
        { text: "AuthX", link: "platform-system/authx-error-code-design" },
        { text: "Flowx-Design", link: "platform-system/flowx-design" },
        { text: "ApiX", link: "platform-system/web-telescope" },
    ],
    // 相册独立展示，摄影理论页保留文章导航。
    "/photography/my-life/": false,
    "/photography/": [
        { text: "摄影知识", link: "/photography/" },
        { text: "摄像-曝光", link: "video-exposure" },
    ],
    "/product/": productTeamSidebar,
    "/team/": productTeamSidebar,
    "/business/": [
        {
            text: "商业基础",
            prefix: "business-basics/",
            collapsible: true,
            expanded: true,
            children: [
                "business-model-generation",
            ],
        },
        {
            text: "战略与竞争",
            prefix: "strategy-competition/",
            collapsible: true,
            expanded: true,
            children: [
                "good-strategy-bad-strategy",
                "competitive-strategy",
            ],
        },
        {
            text: "市场与客户",
            prefix: "market-customer/",
            collapsible: true,
            expanded: true,
            children: [
                "positioning",
                "marketing-management",
            ],
        },
        {
            text: "销售与谈判",
            prefix: "sales-negotiation/",
            collapsible: true,
            expanded: true,
            children: [
                "spin-selling",
                "influence",
                "high-probability-selling",
                "getting-to-yes",
                "secrets-of-power-negotiating",
            ],
        },
        {
            text: "财务与经营",
            prefix: "finance-operation/",
            collapsible: true,
            expanded: true,
            children: [
                "financial-statements",
                "financial-intelligence",
                "warren-buffett-accounting",
            ],
        },
        {
            text: "运营与供应链",
            prefix: "operations-supply-chain/",
            collapsible: true,
            expanded: true,
            children: [
                "the-goal",
                "toyota-production-system",
                "supply-chain-management",
                "operations-management",
            ],
        },
        {
            text: "管理与组织",
            prefix: "management-organization/",
            collapsible: true,
            expanded: true,
            children: [
                "effective-executive",
                "practice-of-management",
                "high-output-management",
                "netflix-culture",
            ],
        },
        {
            text: "创业与增长",
            prefix: "startup-growth/",
            collapsible: true,
            expanded: true,
            children: [
                "zero-to-one",
                "lean-startup",
                "innovators-dilemma",
                "crossing-the-chasm",
            ],
        },
    ],
    "/architecture/": [
        {
            text: "软件架构",
            prefix: "software-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "monolithic",
                "layered",
                "mvc",
                "modular-monolith",
                "hexagonal",
                "onion",
                "clean-architecture",
                "event-driven",
                "microkernel",
                "microservices",
            ],
        },
        {
            text: "分布式 / 系统架构",
            prefix: "distributed-system-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "soa",
                "microservices",
                "serverless",
                "event-driven-architecture",
                "cqrs",
                "event-sourcing",
                "actor-model",
                "master-worker",
                "shared-nothing",
            ],
        },
        {
            text: "数据架构",
            prefix: "data-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "database-replication",
                "database-sharding",
                "read-write-splitting",
                "data-lake",
                "data-warehouse",
                "lakehouse",
                "lambda-architecture",
                "kappa-architecture",
            ],
        },
        {
            text: "部署架构",
            prefix: "deployment-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "single-node-deployment",
                "cluster-deployment",
                "active-standby",
                "active-active",
                "multi-active",
                "containerized-architecture",
                "kubernetes-architecture",
                "blue-green-deployment",
                "multi-region-deployment",
            ],
        },
        {
            text: "高可用架构",
            prefix: "high-availability-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "load-balancing",
                "failover",
                "circuit-breaker",
                "rate-limiting",
                "fallback",
                "retry",
                "timeout",
                "disaster-recovery",
                "replicas",
            ],
        },
    ],
    "/database/": [
        {
            text: "MySQL",
            collapsible: true,
            expanded: true,
            children: [
                { text: "数据库基础与安装使用", link: "mysql" },
                { text: "数据类型", link: "mysql-data-types" },
                { text: "管理员操作与权限原理", link: "mysql-administration" },
                { text: "DDL：数据库与表结构管理", link: "mysql-ddl" },
                { text: "DML：新增、修改与删除", link: "mysql-dml" },
                { text: "SELECT：查询基础", link: "mysql-select" },
                { text: "条件查询：WHERE 与条件表达式", link: "mysql-where" },
                { text: "排序与分页：ORDER BY 和 LIMIT", link: "mysql-order-pagination" },
                { text: "分组查询与聚合统计", link: "mysql-group-by" },
                { text: "常见函数与窗口函数", link: "mysql-functions" },
                { text: "连接查询：JOIN 与多表关联", link: "mysql-join" },
                { text: "子查询与 CTE", link: "mysql-subqueries" },
                { text: "MySQL 内部架构", link: "mysql-architecture" },
                { text: "索引原理", link: "mysql-indexes" },
                { text: "事务与锁", link: "mysql-transactions" },
                { text: "日志与持久化", link: "mysql-logs" },
                { text: "SQL 性能优化", link: "mysql-performance" },
                { text: "MySQL 主从复制", link: "mysql-replication" },
                { text: "MySQL 高可用架构", link: "mysql-ha" },
                { text: "分库分表与分布式数据库", link: "mysql-sharding" },
                // {text: "MySQL 双向异步复制 + 表级过滤", link: "mysql-sync-data"},
                { text: "分库分表与分布式数据库", link: "mysql-sharding" },
            ],
        },
        {
            text: "MongoDB",
            collapsible: true,
            expanded: true,
            children: [
                { text: "文档数据库基础与安装使用", link: "mongodb" },
            ],
        },
        {
            text: "数据库版本管理",
            collapsible: true,
            expanded: true,
            children: [
                { text: "Flyway", link: "flyway" },
            ],
        },
    ],
    "/middleware/": [
        {
            text: "缓存",
            prefix: "cache/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Redis",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "Redis 基础入门", link: "redis" },
                        { text: "数据结构", link: "redis-data-structures" },
                        { text: "核心原理", link: "redis-internals" },
                        { text: "数据持久化", link: "redis-persistence" },
                        { text: "高可用", link: "redis-ha" },
                        { text: "分布式集群", link: "redis-cluster" },
                        { text: "高级应用", link: "redis-advanced" },
                        { text: "生产运维", link: "redis-operations" },
                        { text: "源码学习", link: "redis-source" },
                    ],
                },
                {
                    text: "Memcached",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "memcached" },
                    ],
                },
            ],
        },
        {
            text: "消息队列",
            prefix: "message-queue/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "RabbitMQ",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "rabbitmq" },
                        { text: "Docker 部署 RabbitMQ 集群", link: "rabbitmq-docker-cluster" },
                    ],
                },
                {
                    text: "Kafka",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "kafka" },
                    ],
                },
            ],
        },
        {
            text: "搜索",
            prefix: "search/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Elasticsearch",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "elasticsearch" },
                    ],
                }
            ],
        },
        {
            text: "注册发现",
            prefix: "service-discovery/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Nacos",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "nacos" },
                    ],
                }
            ],
        },
        {
            text: "配置中心",
            prefix: "config-center/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Nacos",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "nacos" },
                    ],
                }
            ],
        },
        {
            text: "API 网关",
            prefix: "api-gateway/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Nginx",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "nginx" },
                        { text: "核心配置", link: "core" },
                        { text: "代理与转发", link: "proxy" },
                    ],
                },
                {
                    text: "APISIX",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "apisix" },
                    ],
                },
                {
                    text: "Traefik",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "traefik" },
                    ],
                },
            ],
        },
        {
            text: "对象存储",
            prefix: "object-storage/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "WebDAV 部署与 Zotero 同步",

                    link: "webdav-zotero"
                },
                {
                    text: "MinIO",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "minio" },
                    ],
                },
                {
                    text: "S3",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "s3" },
                    ],
                },
            ],
        },
        {
            text: "任务调度",
            prefix: "scheduler/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "XXL-JOB",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "xxl-job" },
                    ],
                },
                {
                    text: "Quartz",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "quartz" },
                    ],
                },
                {
                    text: "Airflow",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "airflow" },
                    ],
                },
            ],
        },
        {
            text: "分布式协调",
            prefix: "coordination/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "ZooKeeper",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "zookeeper" },
                    ],
                },
                {
                    text: "etcd",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "etcd" },
                    ],
                },
            ],
        },
        {
            text: "日志",
            prefix: "logging/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Elasticsearch",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "elasticsearch" },
                    ],
                },
                {
                    text: "Loki",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "loki" },
                    ],
                },
                {
                    text: "Fluent Bit",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "fluent-bit" },
                    ],
                },
            ],
        },
        {
            text: "监控",
            prefix: "monitoring/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Prometheus",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "prometheus" },
                    ],
                },
                {
                    text: "Grafana",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "grafana" },
                    ],
                },
            ],
        },
        {
            text: "链路追踪",
            prefix: "tracing/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Jaeger",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "jaeger" },
                    ],
                },
                {
                    text: "SkyWalking",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "skywalking" },
                    ],
                },
                {
                    text: "Zipkin",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "zipkin" },
                    ],
                },
            ],
        },
        {
            text: "服务代理",
            prefix: "service-proxy/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Envoy",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "envoy" },
                    ],
                },
            ],
        },
        {
            text: "工作流",
            prefix: "workflow/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Temporal",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "temporal" },
                    ],
                },
                {
                    text: "Camunda",
                    collapsible: true,
                    expanded: true,
                    children: [
                        { text: "概览", link: "camunda" },
                    ],
                },
            ],
        },
    ],
    "/ops/": [
        {
            text: "软件安装",
            collapsible: true,
            expanded: true,
            children: [
                "software-installation/docker-ubuntu-22-04",
                "software-installation/git-linux",
                "software-installation/jenkins-linux",
                "software-installation/mysql-linux",
                "software-installation/rabbitmq-linux",
                "software-installation/elk-linux",
                "software-installation/mise-linux",
                "software-installation/vmware-workstation-pro",
            ],
        },
        {
            text: "Linux",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/linux-docker-log-disk-cleanup",
                "system-basics/linux-time-sync",
                { text: "C++部署到Linux作为systemd", link: "system-basics/cpp-deploy-linux-systemd" },
            ],
        },
        {
            text: "Windows",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/windows-smb-storage-mount",
            ],
        },
        {
            text: "Docker",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/docker/docker-auth",
                "system-basics/docker/docker-volume",
                "system-basics/docker/docker-network"
            ],
        },
        {
            text: "Kubernetes",
            collapsible: true,
            expanded: true,
            children: [
                { text: "K8s-基础与前言", link: "container-orchestration/kubernetes/basic-intro" },
                { text: "K8s-kubeadm 集群安装", link: "container-orchestration/kubernetes/kubeadm-install" },
                { text: "K8s-二进制集群安装", link: "container-orchestration/kubernetes/binary-install" },
                { text: "K8s-容器编排平台对比", link: "container-orchestration/kubernetes/orchestration-compare" },
                { text: "K8s-架构与核心组件", link: "container-orchestration/kubernetes/architecture-components" },
                {
                    text: "K8s-资源、对象与期望状态",
                    link: "container-orchestration/kubernetes/resource-object-desired-state"
                },
                { text: "K8s-资源作用域", link: "container-orchestration/kubernetes/resources-controllers" },
                { text: "K8s-有状态和无状态服务", link: "container-orchestration/kubernetes/stateful-stateless" },
                { text: "K8s-资源对象", link: "container-orchestration/kubernetes/resources" },
                { text: "K8s-Pod", link: "container-orchestration/kubernetes/pod" },
                { text: "K8s-控制器", link: "container-orchestration/kubernetes/controller" },
                { text: "K8s-StatefulSet", link: "container-orchestration/kubernetes/statefulset" },
                { text: "K8s-DaemonSet、Job 与 CronJob", link: "container-orchestration/kubernetes/daemon-process" },
                { text: "K8s-Service 与 Ingress", link: "container-orchestration/kubernetes/service" },
                {
                    text: "K8s-存储、配置、Downward API 与 RBAC",
                    link: "container-orchestration/kubernetes/storage-config-rbac"
                },
                { text: "K8s-常用命令", link: "container-orchestration/kubernetes/kubectl-common-commands" },
                { text: "K8s-Kubernetes API", link: "container-orchestration/kubernetes/kubernetes-api" },
                { text: "K8s-Pod 基础操作与 YAML 配置", link: "container-orchestration/kubernetes/pod-basic-yaml" },
                { text: "K8s-Pod 探针", link: "container-orchestration/kubernetes/pod-probes" },
                { text: "K8s-深入启动探针", link: "container-orchestration/kubernetes/startup-probe-deep-dive" },
                { text: "K8s-深入存活探针", link: "container-orchestration/kubernetes/liveness-probe-deep-dive" },
                { text: "K8s-深入就绪探针", link: "container-orchestration/kubernetes/readiness-probe-deep-dive" },
                { text: "K8s-Pod 生命周期", link: "container-orchestration/kubernetes/pod-lifecycle" },
                { text: "K8s-深入 PreStop", link: "container-orchestration/kubernetes/prestop-deep-dive" },
                { text: "K8s-标签", link: "container-orchestration/kubernetes/labels" },
                { text: "K8s-常规操作", link: "container-orchestration/kubernetes/common-operations" },
                { text: "K8s-Deployment", link: "container-orchestration/kubernetes/deployment" },
                { text: "K8s-Deployment 滚动更新", link: "container-orchestration/kubernetes/deployment-rolling-update" },
                { text: "K8s-Deployment 回滚", link: "container-orchestration/kubernetes/deployment-rollback" },
                {
                    text: "K8s-Deployment 扩缩容与暂停恢复",
                    link: "container-orchestration/kubernetes/deployment-scale-pause-resume"
                },
                { text: "K8s-HPA", link: "container-orchestration/kubernetes/hpa" },
                { text: "K8s-配置管理", link: "container-orchestration/kubernetes/config-management" },
                { text: "K8s-存储管理", link: "container-orchestration/kubernetes/storage-management" },
                { text: "K8s-cronjob", link: "container-orchestration/kubernetes/cronjob" },
                { text: "K8s-污点与容忍", link: "container-orchestration/kubernetes/taints-tolerations" },
                { text: "K8s-亲和力", link: "container-orchestration/kubernetes/affinity" },
                { text: "K8s-helm", link: "container-orchestration/kubernetes/helm" },
                { text: "K8s-其他", link: "container-orchestration/kubernetes/other" },
                "container-orchestration/kubernetes-operator",
            ],
        },
        {
            text: "OpenShift",
            collapsible: true,
            expanded: true,
            children: [
                "container-orchestration/openshift",
            ],
        },
        {
            text: "Azure",
            collapsible: true,
            expanded: true,
            children: [
                "container-orchestration/virtualization-cloud/azure",
            ],
        },
        {
            text: "VMware vSphere",
            collapsible: true,
            expanded: true,
            children: [
                "container-orchestration/virtualization-cloud/vmware-vsphere",
            ],
        },
        {
            text: "Ansible",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/automation-ops/ansible",
            ],
        },
        {
            text: "Jenkins",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/ci-cd/jenkins",
            ],
        },
        {
            text: "SonarQube",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/ci-cd/sonarqube",
            ],
        },
        {
            text: "Terraform",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/infrastructure-as-code/terraform",
            ],
        },
        {
            text: "Git",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/version-control/git",
            ],
        },
        {
            text: "Puppet",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/automation-ops/puppet",
            ],
        },
        {
            text: "Chef",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/automation-ops/chef",
            ],
        },
        {
            text: "反向代理",
            collapsible: true,
            expanded: true,
            children: [
                "service-gateway/reverse-proxy",
                "service-gateway/https-tls",
            ],
        },
        {
            text: "Caddy",
            collapsible: true,
            expanded: true,
            children: [
                "service-gateway/caddy",
            ],
        },
        {
            text: "HAProxy",
            collapsible: true,
            expanded: true,
            children: [
                "service-gateway/haproxy",
                "service-gateway/load-balancing"
            ],
        },
        {
            text: "Keepalived 和 VIP",
            link: "service-gateway/keepalivedAndVip",
        },
        {
            text: "DNS",
            collapsible: true,
            expanded: true,
            children: [
                "service-gateway/dns",
            ],
        },
        {
            text: "MySQL",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/database-ops/mysql",
                "system-basics/database-ops/mysql-workbench",
            ],
        },
        {
            text: "PostgreSQL",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/database-ops/postgresql",
                "system-basics/database-ops/pgadmin",
            ],
        },
        {
            text: "Wireshark",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/network/wireshark",
            ],
        },
        {
            text: "Nmap",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/network/nmap",
            ],
        },
        {
            text: "PuTTY",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/network/putty",
            ],
        },
        {
            text: "SecureCRT",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/network/securecrt",
            ],
        },
        {
            text: "青龙定时备份",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/storage-backup/qinglong-docker-mysql-backup",
            ],
        },
        {
            text: "Veeam Backup",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/storage-backup/veeam-backup",
            ],
        },
        {
            text: "ACL",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/acl",
            ],
        },
        {
            text: "Burp Suite",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/burp-suite",
            ],
        },
        {
            text: "Fail2ban",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/fail2ban",
            ],
        },
        {
            text: "Metasploit",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/metasploit",
            ],
        },
        {
            text: "OpenVAS",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/openvas",
            ],
        },
        {
            text: "Snort",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/snort",
            ],
        },
        {
            text: "Prometheus",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/monitoring/prometheus",
            ],
        },
        {
            text: "Zabbix",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/monitoring/zabbix",
            ],
        },
        {
            text: "Nagios",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/monitoring/nagios",
            ],
        },
        {
            text: "Grafana",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/visualization/grafana",
            ],
        },
        {
            text: "ELK Stack",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/logging/elk-stack",
            ],
        },
        {
            text: "Graylog",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/logging/graylog",
            ],
        },
        {
            text: "New Relic",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/apm/new-relic",
            ],
        },
        {
            text: "AppDynamics",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/apm/appdynamics",
            ],
        },
        {
            text: "故障排查",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/troubleshooting",
            ],
        },
    ],
});
