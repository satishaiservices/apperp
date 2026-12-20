"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParseEntityIdPipe = exports.ENTITY_ID_PATTERN = void 0;
exports.IsEntityId = IsEntityId;
const common_1 = require("@nestjs/common");
const class_validator_1 = require("class-validator");
exports.ENTITY_ID_PATTERN = /^[A-Za-z0-9-]{1,36}$/;
function IsEntityId(options) {
    return (0, class_validator_1.Matches)(exports.ENTITY_ID_PATTERN, {
        message: '$property must be a valid id',
        ...options,
    });
}
class ParseEntityIdPipe {
    transform(value) {
        if (typeof value !== 'string' || !exports.ENTITY_ID_PATTERN.test(value)) {
            throw new common_1.BadRequestException('Validation failed (valid id is expected)');
        }
        return value;
    }
}
exports.ParseEntityIdPipe = ParseEntityIdPipe;
//# sourceMappingURL=entity-id.js.map