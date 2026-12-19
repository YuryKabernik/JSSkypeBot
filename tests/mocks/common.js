function createLogger() {
    const errors = [];
    return {
        errors,
        logInfo: () => {},
        logError: error => errors.push(error)
    };
}

function createFormatter() {
    return {
        lookup: key => key,
        format: (key, values) => `${key}:${values.name}`
    };
}

module.exports = { createLogger, createFormatter };
