import { ERROR_CODES } from '@omar/shared';
import { Employee } from '../models/Employee.js';
import { Team } from '../models/Team.js';
import { toTeam } from '../presenters/index.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta } from '../utils/ApiResponse.js';
import { getPage, searchFilter } from '../utils/pagination.js';
import { includesId } from './scope.service.js';

const teamPopulate = [
  { path: 'leader', select: 'firstName lastName employeeCode jobTitle profileImage' },
  { path: 'members', select: 'firstName lastName employeeCode jobTitle profileImage' },
];

export async function listTeams(scope, query) {
  const page = getPage(query);
  const filter = { ...searchFilter(query.q, ['name', 'description']) };
  if (scope.level !== 'company') filter._id = { $in: scope.teamIds };
  const [items, total] = await Promise.all([
    Team.find(filter).populate(teamPopulate).sort({ name: 1 }).skip(page.skip).limit(page.limit),
    Team.countDocuments(filter),
  ]);
  return {
    items: items.map(toTeam),
    meta: pageMeta({ page: page.page, limit: page.limit, total }),
  };
}

export async function getTeam(scope, id) {
  if (scope.level !== 'company' && !includesId(scope.teamIds, id)) {
    throw new ApiError(404, 'Team not found', ERROR_CODES.NOT_FOUND);
  }
  const team = await Team.findById(id).populate(teamPopulate);
  if (!team) throw new ApiError(404, 'Team not found', ERROR_CODES.NOT_FOUND);
  return toTeam(team);
}

export async function createTeam(input) {
  const ids = memberIdsOf(input);
  await assertEmployees(ids);
  const team = await Team.create({
    name: input.name,
    description: input.description || '',
    leader: input.leaderId || null,
    members: ids,
    isActive: true,
  });
  await assignPeople(team._id, ids);
  const populated = await Team.findById(team._id).populate(teamPopulate);
  return toTeam(populated);
}

function memberIdsOf(input) {
  return [...new Set([...(input.memberIds || []), ...(input.leaderId ? [input.leaderId] : [])])];
}

async function assertEmployees(ids) {
  if (!ids.length) return;
  const found = await Employee.countDocuments({ _id: { $in: ids } });
  if (found !== ids.length) {
    throw new ApiError(400, 'One or more employees do not exist', ERROR_CODES.VALIDATION_ERROR);
  }
}

async function assignPeople(teamId, ids) {
  if (!ids.length) return;
  await Team.updateMany(
    { _id: { $ne: teamId }, $or: [{ members: { $in: ids } }, { leader: { $in: ids } }] },
    { $pull: { members: { $in: ids } } },
  );
  await Team.updateMany(
    { _id: { $ne: teamId }, leader: { $in: ids } },
    { $set: { leader: null } },
  );
  await Employee.updateMany({ _id: { $in: ids } }, { $set: { team: teamId } });
}

export async function updateTeam(id, input) {
  const team = await Team.findById(id);
  if (!team) throw new ApiError(404, 'Team not found', ERROR_CODES.NOT_FOUND);
  const ids = memberIdsOf(input);
  await assertEmployees(ids);
  const previous = [...new Set([
    ...team.members.map((member) => String(member)),
    ...(team.leader ? [String(team.leader)] : []),
  ])];
  const next = new Set(ids.map(String));
  const removed = previous.filter((memberId) => !next.has(memberId));
  team.name = input.name;
  team.description = input.description || '';
  team.leader = input.leaderId || null;
  team.members = ids;
  await team.save();
  await assignPeople(team._id, ids);
  if (removed.length) {
    await Employee.updateMany({ _id: { $in: removed }, team: team._id }, { $set: { team: null } });
  }
  const populated = await Team.findById(team._id).populate(teamPopulate);
  return toTeam(populated);
}
