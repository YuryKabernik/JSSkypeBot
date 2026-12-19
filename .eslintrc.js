module.exports = {
    extends: 'standard',
    rules: {
        semi: [2, 'always'],
        indent: [2, 4],
        'no-return-await': 0,
        'space-before-function-paren': ['error', {
            anonymous: 'always',
            named: 'never',
            asyncArrow: 'always'
        }],
        'template-curly-spacing': [2, 'always'],
        'operator-linebreak': [2, 'after', {
            overrides: {
                '?': 'after',
                ':': 'after'
            }
        }]
    },
    overrides: [{
        files: ['tests/**/*.js', 'playwright.config.js'],
        rules: {
            indent: [2, 4, { SwitchCase: 1 }],
            'template-curly-spacing': [2, 'never'],
            'operator-linebreak': 0
        }
    }]
};
