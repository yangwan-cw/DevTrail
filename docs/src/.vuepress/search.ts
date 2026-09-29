const CJK_RUN = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]+/gu;
const CJK_CHAR = /^[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]$/u;

const addCjkNgrams = (value: string, output: string[]) => {
  if (value.length === 1) {
    output.push(value);
    return;
  }

  for (let index = 0; index < value.length - 1; index += 1) {
    output.push(value.slice(index, index + 2));
  }
};

/**
 * SlimSearch 默认按空格和标点分词，连续中文会被视为一个超长词。
 * 建立中文二字索引后，可以支持“相机”“证书”“反向代理”等常用短语搜索。
 */
export const tokenizeSearchText = (text: string): string[] => {
  const output: string[] = [];
  let cursor = 0;

  for (const match of text.matchAll(CJK_RUN)) {
    const before = text.slice(cursor, match.index);
    if (before) output.push(...before.split(/[\n\r\p{Z}\p{P}]+/u).filter(Boolean));

    addCjkNgrams(match[0], output);
    cursor = (match.index ?? cursor) + match[0].length;
  }

  const tail = text.slice(cursor);
  if (tail) output.push(...tail.split(/[\n\r\p{Z}\p{P}]+/u).filter(Boolean));

  return output;
};

/**
 * 查询使用重叠二字片段，并配合 AND 保证长中文短语的每个片段都出现。
 * 英文、数字和路径保留为完整查询词。
 */
export const splitSearchQuery = async (query: string): Promise<string[]> => {
  const output: string[] = [];
  let cursor = 0;

  for (const match of query.matchAll(CJK_RUN)) {
    const before = query.slice(cursor, match.index);
    if (before) output.push(...before.split(/[\n\r\p{Z}\p{P}]+/u).filter(Boolean));

    addCjkNgrams(match[0], output);
    cursor = (match.index ?? cursor) + match[0].length;
  }

  const tail = query.slice(cursor);
  if (tail) output.push(...tail.split(/[\n\r\p{Z}\p{P}]+/u).filter(Boolean));

  return output;
};
