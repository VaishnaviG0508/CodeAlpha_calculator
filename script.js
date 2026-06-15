document.addEventListener('DOMContentLoaded', () => {
    const expressionEl = document.getElementById('expression');
    const previewEl = document.getElementById('preview');
    const buttons = document.querySelectorAll('.btn');

    let currentExpression = '';
    let isCalculated = false;

    // Operator mapping for display
    const displayMap = {
        '*': '×',
        '/': '÷',
        '-': '−',
        '+': '+'
    };

    // Helper: update display elements
    function updateDisplay() {
        // Format expression for readability
        let formattedExp = currentExpression
            .replace(/\*/g, ' × ')
            .replace(/\//g, ' ÷ ')
            .replace(/\-/g, ' − ')
            .replace(/\+/g, ' + ');
        
        expressionEl.textContent = formattedExp;

        if (currentExpression === '') {
            previewEl.textContent = '0';
            return;
        }

        // Live preview calculation
        try {
            const result = safeEvaluate(currentExpression);
            if (result !== null && !isNaN(result)) {
                previewEl.textContent = formatResult(result);
            } else {
                // Keep the preview as is if we can't evaluate fully yet
                // (e.g. typing "5+")
                if (currentExpression.match(/[+\-*/.]$/)) {
                    // It's trailing operator/decimal, just let it be, 
                    // or try evaluating without the last character
                    const tempExp = currentExpression.slice(0, -1);
                    if (tempExp) {
                        const tempResult = safeEvaluate(tempExp);
                        if (tempResult !== null && !isNaN(tempResult)) {
                            previewEl.textContent = formatResult(tempResult);
                        }
                    }
                }
            }
        } catch (e) {
            // Silently ignore live evaluation errors (incomplete expressions)
        }
    }

    // Safely evaluate math expression without using raw eval
    function safeEvaluate(expr) {
        // Remove spaces
        let sanitized = expr.replace(/\s+/g, '');
        
        // Strict regex validation: only numbers, decimal points, and operators are allowed
        if (!/^[-+*/.0-9]+$/.test(sanitized)) {
            return null;
        }

        // Catch trailing operators
        if (/[+\-*/]$/.test(sanitized)) {
            return null;
        }

        try {
            // Using Function constructor is safer than eval when input is strictly validated
            const func = new Function('"use strict"; return (' + sanitized + ')');
            return func();
        } catch (error) {
            return null;
        }
    }

    // Format the number to avoid excessive decimal places and large numbers overflowing
    function formatResult(num) {
        // Limit to 8 decimal places to handle JS floating point issues (e.g. 0.1 + 0.2)
        const rounded = Number(Math.round(num + 'e8') + 'e-8');
        let str = rounded.toString();
        
        // If string is very long, use exponential notation or truncate
        if (str.length > 12) {
            str = rounded.toPrecision(10);
        }
        return str;
    }

    // Handle Input
    function handleInput(value, type) {
        if (isCalculated && type === 'number') {
            // If we just calculated and user types a number, start fresh
            currentExpression = value;
            isCalculated = false;
        } else if (isCalculated && type === 'operator') {
            // If we just calculated and user types an operator, continue from result
            currentExpression = previewEl.textContent + value;
            isCalculated = false;
        } else if (type === 'number') {
            currentExpression += value;
        } else if (type === 'operator') {
            // Prevent consecutive operators
            if (currentExpression === '' && value !== '-') {
                // Allow starting with negative number
                return;
            }
            
            const lastChar = currentExpression.slice(-1);
            if (['+', '-', '*', '/'].includes(lastChar)) {
                // Replace last operator
                currentExpression = currentExpression.slice(0, -1) + value;
            } else if (lastChar === '.') {
                // Avoid operator directly after decimal point
                return;
            } else {
                currentExpression += value;
            }
        } else if (type === 'decimal') {
            // Prevent multiple decimals in the same number
            const parts = currentExpression.split(/[+\-*/]/);
            const currentPart = parts[parts.length - 1];
            if (!currentPart.includes('.')) {
                // If the last character is an operator or empty string, prepend 0
                if (currentExpression === '' || ['+', '-', '*', '/'].includes(currentExpression.slice(-1))) {
                    currentExpression += '0.';
                } else {
                    currentExpression += '.';
                }
            }
        }

        updateDisplay();
    }

    // Actions
    function handleAction(action) {
        if (action === 'clear') {
            currentExpression = '';
            isCalculated = false;
            updateDisplay();
        } else if (action === 'backspace') {
            if (isCalculated) {
                currentExpression = '';
                isCalculated = false;
            } else {
                currentExpression = currentExpression.slice(0, -1);
            }
            updateDisplay();
        } else if (action === 'calculate') {
            if (!currentExpression) return;
            
            const result = safeEvaluate(currentExpression);
            if (result !== null && !isNaN(result)) {
                previewEl.textContent = formatResult(result);
                expressionEl.textContent = currentExpression
                    .replace(/\*/g, ' × ')
                    .replace(/\//g, ' ÷ ')
                    .replace(/\-/g, ' − ')
                    .replace(/\+/g, ' + ') + ' =';
                isCalculated = true;
            } else {
                // Shows "Error" briefly if invalid and trying to calculate
                const temp = previewEl.textContent;
                previewEl.textContent = 'Error';
                setTimeout(() => {
                    previewEl.textContent = temp;
                }, 1000);
            }
        }
    }

    // Event Listeners for UI Buttons
    buttons.forEach(button => {
        button.addEventListener('click', () => {
            // Trigger animation
            button.classList.add('keyboard-active');
            setTimeout(() => button.classList.remove('keyboard-active'), 100);

            if (button.dataset.action) {
                handleAction(button.dataset.action);
            } else if (button.classList.contains('operator')) {
                handleInput(button.dataset.value, 'operator');
            } else if (button.dataset.value === '.') {
                handleInput('.', 'decimal');
            } else {
                handleInput(button.dataset.value, 'number');
            }
        });
    });

    // Keyboard Support
    document.addEventListener('keydown', (e) => {
        let key = e.key;
        
        // Map some keys
        if (key === 'Enter' || key === '=') {
            e.preventDefault();
            handleAction('calculate');
            highlightKey('Enter');
        } else if (key === 'Escape') {
            handleAction('clear');
            highlightKey('Escape');
        } else if (key === 'Backspace') {
            handleAction('backspace');
            highlightKey('Backspace');
        } else if (['+', '-', '*', '/'].includes(key)) {
            handleInput(key, 'operator');
            highlightKey(key);
        } else if (key === '.') {
            handleInput('.', 'decimal');
            highlightKey('.');
        } else if (/^[0-9]$/.test(key)) {
            handleInput(key, 'number');
            highlightKey(key);
        } else if (key.toLowerCase() === 'c') {
            handleAction('clear');
            highlightKey('Escape'); // 'C' maps to clear visually mapped to Escape btn
        }
    });

    function highlightKey(key) {
        // Find corresponding button and trigger highlight
        const btn = document.querySelector(`.btn[data-key="${key}"]`) || document.querySelector(`.btn[data-value="${key}"]`);
        if (btn) {
            btn.classList.add('keyboard-active');
            setTimeout(() => btn.classList.remove('keyboard-active'), 150);
        }
    }
});
