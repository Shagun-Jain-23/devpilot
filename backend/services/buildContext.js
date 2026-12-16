function buildContext(results) {
  const context = results.map((chunk, index) => {
    return `
Source ${index + 1}
File: ${chunk.filePath}

${chunk.content}
`;
  });

  return context.join("\n-------------------\n");
}

module.exports = buildContext;