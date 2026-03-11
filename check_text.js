const fs = require('fs');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

function checkFile(filePath) {
    const code = fs.readFileSync(filePath, 'utf8');
    const ast = parser.parse(code, {
        sourceType: 'module',
        plugins: ['jsx', 'typescript'],
    });

    traverse(ast, {
        JSXText(path) {
            const text = path.node.value;
            // if text is just whitespace, ignore it
            if (text.trim() === '') return;

            // go up and see if the parent is <Text> or <Animated.Text>
            let isInsideText = false;
            let current = path.parentPath;
            while (current) {
                if (current.isJSXElement()) {
                    const nameNode = current.node.openingElement.name;
                    let componentName = '';
                    if (nameNode.type === 'JSXIdentifier') {
                        componentName = nameNode.name;
                    } else if (nameNode.type === 'JSXMemberExpression') {
                        componentName = `${nameNode.object.name}.${nameNode.property.name}`;
                    }
                    if (componentName === 'Text' || componentName === 'Animated.Text' || componentName === 'TSpan' || componentName === 'TextPath') {
                        isInsideText = true;
                        break;
                    }
                }
                current = current.parentPath;
            }

            if (!isInsideText) {
                console.log(`[${filePath}] Found raw text not in <Text>: ${JSON.stringify(text)} (Line: ${path.node.loc.start.line})`);
            }
        },
        JSXExpressionContainer(path) {
            // check if it's returning a string or number without being in <Text>
            // this is harder statically, but if it's literally {'string'} or {1} we can catch it
            const expr = path.node.expression;
            if (expr.type === 'StringLiteral' || expr.type === 'NumericLiteral') {
                let isInsideText = false;
                let current = path.parentPath;
                while (current) {
                    if (current.isJSXElement()) {
                        const nameNode = current.node.openingElement.name;
                        let componentName = '';
                        if (nameNode.type === 'JSXIdentifier') {
                            componentName = nameNode.name;
                        } else if (nameNode.type === 'JSXMemberExpression') {
                            componentName = `${nameNode.object.name}.${nameNode.property.name}`;
                        }

                        // Note: Svg allows certain text components but react-native Text is standard.
                        // Some components like attributes don't count, JSXExpressionContainer could be an attribute
                        if (componentName === 'Text' || componentName === 'Animated.Text') {
                            isInsideText = true;
                            break;
                        }
                    }
                    // If it's a JSXAttribute, then it's prop={...}, which is perfectly fine.
                    if (current.isJSXAttribute()) {
                        isInsideText = true;
                        break;
                    }
                    current = current.parentPath;
                }
                if (!isInsideText) {
                    console.log(`[${filePath}] Found raw expression not in <Text>: ${JSON.stringify(expr.value)} (Line: ${path.node.loc.start.line})`);
                }
            }
        }
    });
}

['app/index.tsx', 'app/settings.tsx', 'app/_layout.tsx', 'src/components/DashboardRing.tsx', 'src/components/HydrationCard.tsx', 'src/components/MacrosCard.tsx', 'src/components/MiniLogStream.tsx', 'src/components/WeightTrendCard.tsx'].forEach(checkFile);
