import { PipeTransform } from '@nestjs/common';
import { ValidationOptions } from 'class-validator';
export declare const ENTITY_ID_PATTERN: RegExp;
export declare function IsEntityId(options?: ValidationOptions): PropertyDecorator;
export declare class ParseEntityIdPipe implements PipeTransform<string, string> {
    transform(value: string): string;
}
