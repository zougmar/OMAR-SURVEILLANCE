import { ERROR_CODES, ROLES, canAssignRole } from '@omar/shared';
import { Employee } from '../models/Employee.js';
import { Team } from '../models/Team.js';
import { User } from '../models/User.js';
import { toEmployeeDetail } from '../presenters/index.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta } from '../utils/ApiResponse.js';
import { getPage, searchFilter } from '../utils/pagination.js';
import { recordActivity } from './activity.service.js';
import { hashPassword } from './password.service.js';
import { canSeeEmployee } from './scope.service.js';
import { nextCode } from './sequence.service.js';

async function rolesByEmployee(employees) {
  const accounts = await User.find({ employee: { $in: employees.map((item) => item._id) } }).select('employee role');
  return new Map(accounts.map((account) => [String(account.employee), account.role]));
}

export async function listEmployees(scope, query) {
  const page = getPage(query);
  const filter = {
    ...searchFilter(query.q, ['firstName', 'lastName', 'email', 'employeeCode', 'jobTitle']),
  };
  if (scope.level !== 'company') filter._id = { $in: scope.directoryIds };
  const [items, total] = await Promise.all([
    Employee.find(filter).populate('team', 'name').sort({ createdAt: -1 }).skip(page.skip).limit(page.limit),
    Employee.countDocuments(filter),
  ]);
  const roles = await rolesByEmployee(items);
  return {
    items: items.map((item) => toEmployeeDetail(item, { role: roles.get(String(item._id)) || null })),
    meta: pageMeta({ page: page.page, limit: page.limit, total }),
  };
}

export async function getEmployee(scope, id) {
  const employee = await Employee.findById(id).populate('team', 'name');
  if (!employee || !canSeeEmployee(scope, employee)) {
    throw new ApiError(404, 'Employee not found', ERROR_CODES.NOT_FOUND);
  }
  const account = await User.findOne({ employee: employee._id }).select('role');
  return toEmployeeDetail(employee, { role: account?.role || null });
}

export async function createEmployee(actor, input) {
  if (!canAssignRole(actor.role, input.role)) {
    throw new ApiError(403, 'You cannot assign this role', ERROR_CODES.FORBIDDEN);
  }
  const email = input.email;
  const [existingUser, existingEmployee, team] = await Promise.all([
    User.findOne({ email }).select('_id'),
    Employee.findOne({ email }).select('_id'),
    input.teamId ? Team.findById(input.teamId).select('_id') : null,
  ]);
  if (existingUser || existingEmployee) {
    throw new ApiError(409, 'An account with this email already exists', ERROR_CODES.CONFLICT);
  }
  if (input.teamId && !team) {
    throw new ApiError(404, 'Team not found', ERROR_CODES.NOT_FOUND);
  }

  const employee = await Employee.create({
    employeeCode: await nextCode('employee', 'EMP'),
    firstName: input.firstName,
    lastName: input.lastName,
    phone: input.phone,
    email,
    jobTitle: input.jobTitle,
    employmentStatus: input.employmentStatus,
    hireDate: input.hireDate,
    team: input.teamId || null,
  });

  try {
    const user = await User.create({
      employee: employee._id,
      email,
      passwordHash: await hashPassword(input.password),
      role: input.role,
      preferredLanguage: input.preferredLanguage,
      isActive: true,
    });
    employee.user = user._id;
    await employee.save();
    if (input.teamId) {
      await Team.updateOne({ _id: input.teamId }, { $addToSet: { members: employee._id } });
    }
  } catch (error) {
    await Employee.deleteOne({ _id: employee._id });
    throw error;
  }

  await recordActivity({
    type: 'employee.created',
    actorId: actor._id,
    messageKey: 'activity.employee.created',
    params: { name: `${employee.firstName} ${employee.lastName}` },
  });
  const populated = await Employee.findById(employee._id).populate('team', 'name');
  return toEmployeeDetail(populated, { role: input.role });
}

export async function updateEmployeeRole(actor, scope, id, { role }) {
  const employee = await Employee.findById(id);
  if (!employee || !canSeeEmployee(scope, employee)) {
    throw new ApiError(404, 'Employee not found', ERROR_CODES.NOT_FOUND);
  }
  if (String(employee.user) === String(actor._id)) {
    throw new ApiError(403, 'You cannot change your own role', ERROR_CODES.FORBIDDEN);
  }
  if (!canAssignRole(actor.role, role)) {
    throw new ApiError(403, 'You cannot assign this role', ERROR_CODES.FORBIDDEN);
  }
  const account = await User.findOne({ employee: employee._id });
  if (!account) throw new ApiError(404, 'Employee not found', ERROR_CODES.NOT_FOUND);
  if (account.role === ROLES.OWNER && role !== ROLES.OWNER) {
    const others = await User.countDocuments({ role: ROLES.OWNER, isActive: true, _id: { $ne: account._id } });
    if (others < 1) {
      throw new ApiError(409, 'The company must keep one owner', ERROR_CODES.CONFLICT);
    }
  }
  account.role = role;
  await account.save();
  const populated = await Employee.findById(employee._id).populate('team', 'name');
  return toEmployeeDetail(populated, { role });
}
