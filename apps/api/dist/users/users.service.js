"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const argon2_1 = require("@node-rs/argon2");
const temporary_password_util_1 = require("../common/utils/temporary-password.util");
const prisma_service_1 = require("../database/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
let UsersService = class UsersService {
    prisma;
    audit;
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async getProfile(auth) {
        const membership = await this.prisma.tenantMembership.findFirst({
            where: {
                id: auth.membershipId,
                userId: auth.sub,
                tenantId: auth.tenantId,
                membershipStatus: 'ACTIVE',
                tenant: { is: { status: 'ACTIVE' } },
                user: { is: { status: 'ACTIVE' } },
            },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        username: true,
                        email: true,
                        phone: true,
                        status: true,
                    },
                },
                tenant: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                    },
                },
                membershipRoles: {
                    include: { role: true },
                },
            },
        });
        if (!membership) {
            throw new common_1.NotFoundException('Active membership not found');
        }
        return {
            user: membership.user,
            tenant: membership.tenant,
            membership: {
                id: membership.id,
                status: membership.membershipStatus,
                joinedAt: membership.joinedAt,
            },
            roles: membership.membershipRoles.map((item) => item.role.name),
        };
    }
    async list(auth) {
        return this.prisma.tenantMembership.findMany({
            where: { tenantId: auth.tenantId },
            select: {
                id: true,
                membershipStatus: true,
                joinedAt: true,
                createdAt: true,
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        username: true,
                        email: true,
                        phone: true,
                        status: true,
                    },
                },
                membershipRoles: {
                    select: {
                        role: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async getMember(auth, membershipId) {
        const member = await this.prisma.tenantMembership.findFirst({
            where: {
                id: membershipId,
                tenantId: auth.tenantId,
            },
            select: {
                id: true,
                membershipStatus: true,
                joinedAt: true,
                createdAt: true,
                updatedAt: true,
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        username: true,
                        email: true,
                        phone: true,
                        status: true,
                    },
                },
                membershipRoles: {
                    include: {
                        role: {
                            include: {
                                rolePermissions: {
                                    include: { permission: true },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!member)
            throw new common_1.NotFoundException('Member not found');
        return member;
    }
    async addMember(auth, input) {
        const email = input.email?.trim().toLowerCase();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new common_1.BadRequestException('Valid email is required');
        }
        const requestedRoleIds = input.roleIds ?? [];
        if (!Array.isArray(requestedRoleIds)) {
            throw new common_1.BadRequestException('roleIds must be an array');
        }
        const roleIds = [...new Set(requestedRoleIds)];
        if (roleIds.some((id) => typeof id !== 'string' ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))) {
            throw new common_1.BadRequestException('Invalid role IDs');
        }
        const user = await this.prisma.user.findFirst({
            where: { email, status: 'ACTIVE' },
        });
        if (!user) {
            throw new common_1.NotFoundException('Active registered user not found. New-user invitations are not yet supported.');
        }
        const existing = await this.prisma.tenantMembership.findFirst({
            where: {
                tenantId: auth.tenantId,
                userId: user.id,
            },
        });
        if (existing) {
            throw new common_1.ConflictException('User already belongs to this organization');
        }
        const roles = roleIds.length
            ? await this.prisma.role.findMany({
                where: {
                    tenantId: auth.tenantId,
                    id: { in: roleIds },
                },
            })
            : [];
        if (roles.length !== roleIds.length) {
            throw new common_1.BadRequestException('One or more roles do not belong to this organization');
        }
        if (roles.some((role) => role.name === 'OWNER')) {
            throw new common_1.ForbiddenException('OWNER assignment is restricted to organization creation');
        }
        const result = await this.prisma.$transaction(async (tx) => {
            const membership = await tx.tenantMembership.create({
                data: {
                    tenantId: auth.tenantId,
                    userId: user.id,
                    membershipStatus: 'ACTIVE',
                    joinedAt: new Date(),
                },
            });
            if (roleIds.length) {
                await tx.membershipRole.createMany({
                    data: roleIds.map((roleId) => ({
                        tenantId: auth.tenantId,
                        tenantMembershipId: membership.id,
                        roleId,
                    })),
                });
            }
            return {
                membershipId: membership.id,
                user: {
                    id: user.id,
                    fullName: user.fullName,
                    email: user.email,
                },
                roles: roles.map((role) => ({
                    id: role.id,
                    name: role.name,
                })),
                status: 'ACTIVE',
            };
        });
        await this.audit.log(auth, 'MEMBER_ADDED', 'TenantMembership', result.membershipId, {
            email: result.user.email,
            roleIds,
        });
        return result;
    }
    async setMembershipStatus(auth, membershipId, status) {
        const result = await this.setMembershipStatusTx(auth, membershipId, status);
        const member = await this.prisma.tenantMembership.findFirst({
            where: { id: membershipId, tenantId: auth.tenantId },
            select: { userId: true },
        });
        if (member)
            jwt_auth_guard_1.JwtAuthGuard.invalidateUser(member.userId);
        return result;
    }
    async setMembershipStatusTx(auth, membershipId, status) {
        const result = await this.prisma.$transaction(async (tx) => {
            const membership = await tx.tenantMembership.findFirst({
                where: {
                    id: membershipId,
                    tenantId: auth.tenantId,
                },
                include: {
                    membershipRoles: {
                        include: { role: true },
                    },
                },
            });
            if (!membership) {
                throw new common_1.NotFoundException('Member not found');
            }
            if (membership.membershipStatus === status) {
                return {
                    membershipId,
                    status,
                    message: 'Membership already has this status',
                };
            }
            if (status === 'INACTIVE') {
                const isOwner = membership.membershipRoles.some((item) => item.role.name === 'OWNER');
                if (isOwner) {
                    const activeOwners = await tx.tenantMembership.count({
                        where: {
                            tenantId: auth.tenantId,
                            membershipStatus: 'ACTIVE',
                            membershipRoles: {
                                some: {
                                    role: { name: 'OWNER' },
                                },
                            },
                        },
                    });
                    if (activeOwners <= 1) {
                        throw new common_1.ForbiddenException('Cannot deactivate the last active organization owner');
                    }
                }
            }
            await tx.tenantMembership.update({
                where: {
                    tenantId_id: {
                        tenantId: auth.tenantId,
                        id: membershipId,
                    },
                },
                data: { membershipStatus: status },
            });
            return {
                membershipId,
                status,
            };
        });
        await this.audit.log(auth, 'MEMBER_STATUS_UPDATED', 'TenantMembership', membershipId, {
            status,
        });
        return result;
    }
    async provisionEmployee(auth, input) {
        const fullName = input.fullName?.trim();
        const username = input.username?.trim().toLowerCase();
        const email = input.email?.trim().toLowerCase();
        const phone = input.phone?.trim();
        const password = input.password || 'VyhirEmp@2026';
        const roleName = input.roleName || 'SUPERVISOR';
        if (!fullName || !username || !email || !phone) {
            throw new common_1.BadRequestException('Full name, username, email, and phone number are required');
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            throw new common_1.BadRequestException('Please provide a valid email address');
        }
        if (phone.length < 5) {
            throw new common_1.BadRequestException('Please provide a valid phone number');
        }
        if (password.length < 8) {
            throw new common_1.BadRequestException('Password must be at least 8 characters');
        }
        const existing = await this.prisma.user.findFirst({
            where: {
                OR: [
                    { username },
                    { email },
                ],
            },
        });
        if (existing) {
            throw new common_1.ConflictException('Username or email is already in use');
        }
        let role = await this.prisma.role.findFirst({
            where: { tenantId: auth.tenantId, name: roleName },
        });
        if (!role) {
            role = await this.prisma.role.create({
                data: {
                    tenantId: auth.tenantId,
                    name: roleName,
                    description: `${roleName} Role`,
                    isSystemRole: true,
                },
            });
        }
        const passwordHash = await (0, argon2_1.hash)(password);
        const result = await this.prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    fullName,
                    username,
                    email,
                    phone,
                    passwordHash,
                    status: 'ACTIVE',
                },
            });
            const membership = await tx.tenantMembership.create({
                data: {
                    tenantId: auth.tenantId,
                    userId: user.id,
                    membershipStatus: 'ACTIVE',
                    joinedAt: new Date(),
                },
            });
            await tx.membershipRole.create({
                data: {
                    tenantId: auth.tenantId,
                    tenantMembershipId: membership.id,
                    roleId: role.id,
                },
            });
            return { user, membership, role };
        });
        await this.audit.log(auth, 'USER_PROVISIONED', 'User', result.user.id, {
            email: result.user.email,
            username: result.user.username,
            phone: result.user.phone,
            role: result.role.name,
            membershipId: result.membership.id,
        });
        return {
            success: true,
            membershipId: result.membership.id,
            user: {
                id: result.user.id,
                fullName: result.user.fullName,
                username: result.user.username,
                email: result.user.email,
                phone: result.user.phone,
                role: result.role.name,
            },
            temporaryPassword: password,
        };
    }
    async resetPassword(auth, membershipId, newPassword) {
        const member = await this.prisma.tenantMembership.findFirst({
            where: { id: membershipId, tenantId: auth.tenantId },
            include: { user: true },
        });
        if (!member)
            throw new common_1.NotFoundException('Employee not found');
        const passwordToSet = newPassword?.trim() || (0, temporary_password_util_1.generateTemporaryPassword)();
        if (passwordToSet.length < 10) {
            throw new common_1.BadRequestException('Password must be at least 10 characters');
        }
        const passwordHash = await (0, argon2_1.hash)(passwordToSet);
        await this.prisma.user.update({
            where: { id: member.userId },
            data: {
                passwordHash,
                mustChangePassword: true,
                tokenVersion: { increment: 1 },
                failedLoginCount: 0,
                lockedUntil: null,
            },
        });
        jwt_auth_guard_1.JwtAuthGuard.invalidateUser(member.userId);
        await this.audit.log(auth, 'USER_PASSWORD_RESET', 'User', member.userId, {
            membershipId,
            username: member.user.username,
        });
        return {
            success: true,
            message: 'Password reset successfully',
            username: member.user.username,
            temporaryPassword: passwordToSet,
        };
    }
    async updateEmployee(auth, membershipId, input) {
        const member = await this.prisma.tenantMembership.findFirst({
            where: { id: membershipId, tenantId: auth.tenantId },
            include: {
                user: true,
                membershipRoles: { include: { role: true } },
            },
        });
        if (!member) {
            throw new common_1.NotFoundException('Employee not found');
        }
        const fullName = input.fullName?.trim();
        const username = input.username?.trim().toLowerCase();
        const email = input.email?.trim().toLowerCase();
        const phone = input.phone?.trim();
        const roleName = input.roleName?.trim();
        if (fullName !== undefined && !fullName) {
            throw new common_1.BadRequestException('Full name cannot be empty');
        }
        if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new common_1.BadRequestException('Please provide a valid email address');
        }
        if (phone !== undefined && phone.length < 5) {
            throw new common_1.BadRequestException('Please provide a valid phone number');
        }
        if (username && username !== member.user.username) {
            const taken = await this.prisma.user.findFirst({
                where: { username, id: { not: member.userId } },
            });
            if (taken)
                throw new common_1.ConflictException('Username is already in use');
        }
        if (email && email !== member.user.email) {
            const taken = await this.prisma.user.findFirst({
                where: { email, id: { not: member.userId } },
            });
            if (taken)
                throw new common_1.ConflictException('Email is already in use');
        }
        const currentRoleName = member.membershipRoles[0]?.role?.name;
        if (roleName && roleName !== currentRoleName) {
            if (currentRoleName === 'OWNER') {
                throw new common_1.ForbiddenException('Cannot change the role of an organization owner');
            }
            if (roleName === 'OWNER') {
                throw new common_1.ForbiddenException('OWNER assignment is restricted to organization creation');
            }
        }
        await this.prisma.$transaction(async (tx) => {
            const userData = {};
            if (fullName !== undefined)
                userData.fullName = fullName;
            if (username !== undefined)
                userData.username = username;
            if (email !== undefined)
                userData.email = email;
            if (phone !== undefined)
                userData.phone = phone;
            if (Object.keys(userData).length > 0) {
                await tx.user.update({
                    where: { id: member.userId },
                    data: userData,
                });
            }
            if (roleName && roleName !== currentRoleName) {
                let role = await tx.role.findFirst({
                    where: { tenantId: auth.tenantId, name: roleName },
                });
                if (!role) {
                    role = await tx.role.create({
                        data: {
                            tenantId: auth.tenantId,
                            name: roleName,
                            description: `${roleName} Role`,
                            isSystemRole: true,
                        },
                    });
                }
                await tx.membershipRole.deleteMany({
                    where: { tenantId: auth.tenantId, tenantMembershipId: membershipId },
                });
                await tx.membershipRole.create({
                    data: {
                        tenantId: auth.tenantId,
                        tenantMembershipId: membershipId,
                        roleId: role.id,
                    },
                });
            }
        });
        jwt_auth_guard_1.JwtAuthGuard.invalidateUser(member.userId);
        await this.audit.log(auth, 'USER_UPDATED', 'User', member.userId, {
            membershipId,
            fullName: fullName ?? member.user.fullName,
            username: username ?? member.user.username,
            email: email ?? member.user.email,
            roleName: roleName ?? currentRoleName,
        });
        return this.getMember(auth, membershipId);
    }
    async deleteMember(auth, membershipId) {
        const member = await this.prisma.tenantMembership.findFirst({
            where: { id: membershipId, tenantId: auth.tenantId },
            include: {
                user: true,
                membershipRoles: { include: { role: true } },
                _count: {
                    select: {
                        siteSubmissions: true,
                        attendanceSessions: true,
                        createdDprs: true,
                        reviewedDprs: true,
                        auditLogs: true,
                        activityAssignments: true,
                    },
                },
            },
        });
        if (!member) {
            throw new common_1.NotFoundException('Employee not found');
        }
        const isOwner = member.membershipRoles.some((r) => r.role.name === 'OWNER');
        if (isOwner) {
            throw new common_1.ForbiddenException('Cannot delete an organization owner');
        }
        if (member.userId === auth.sub) {
            throw new common_1.ForbiddenException('Cannot delete your own account');
        }
        const { _count: counts } = member;
        const hasHistory = counts.siteSubmissions > 0 ||
            counts.attendanceSessions > 0 ||
            counts.createdDprs > 0 ||
            counts.reviewedDprs > 0 ||
            counts.auditLogs > 0 ||
            counts.activityAssignments > 0;
        if (hasHistory) {
            throw new common_1.ConflictException('Cannot permanently delete employee with existing field submissions, attendance logs, or audit records. Deactivate them instead.');
        }
        await this.prisma.$transaction(async (tx) => {
            await tx.membershipRole.deleteMany({
                where: { tenantId: auth.tenantId, tenantMembershipId: membershipId },
            });
            await tx.tenantMembership.delete({
                where: { tenantId_id: { tenantId: auth.tenantId, id: membershipId } },
            });
            const otherMemberships = await tx.tenantMembership.count({
                where: { userId: member.userId },
            });
            if (otherMemberships === 0 && !member.user.isPlatformAdmin) {
                await tx.passwordResetCode.deleteMany({
                    where: { userId: member.userId },
                });
                await tx.user.delete({
                    where: { id: member.userId },
                });
            }
        });
        jwt_auth_guard_1.JwtAuthGuard.invalidateUser(member.userId);
        await this.audit.log(auth, 'MEMBER_DELETED', 'TenantMembership', membershipId, {
            userId: member.userId,
            username: member.user.username,
            email: member.user.email,
        });
        return { success: true, message: 'Employee deleted successfully' };
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], UsersService);
//# sourceMappingURL=users.service.js.map