"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestOrigin = requestOrigin;
function requestOrigin(value) {
    if (!value) {
        return undefined;
    }
    const trimmed = value.trim();
    if (!trimmed || /[\r\n]/.test(trimmed)) {
        return undefined;
    }
    try {
        const url = new URL(trimmed);
        if (url.protocol !== 'https:' && url.protocol !== 'http:') {
            return undefined;
        }
        return url.origin;
    }
    catch {
        return undefined;
    }
}
//# sourceMappingURL=request-origin.js.map