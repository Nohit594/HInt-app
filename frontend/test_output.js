const normalizeOutput = (output) => {
    return output
        .trim()
        .split('\n')
        .map((line) =>
            line
                .trim()
                .replace(/\[\s+/g, '[')
                .replace(/\s+\]/g, ']')
                .replace(/\s*,\s*/g, ',')
        )
        .filter((line) => line.length > 0)
        .join('\n');
};

const expected = 'true\r\ntrue\r\nfalse\r\ntrue';
const actual = 'true\ntrue\nfalse\ntrue\n';
console.log("Expected:", JSON.stringify(normalizeOutput(expected)));
console.log("Actual:", JSON.stringify(normalizeOutput(actual)));
console.log("Match:", normalizeOutput(expected) === normalizeOutput(actual));
