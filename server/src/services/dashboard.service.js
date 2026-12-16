import {
  ACTIVE_PROJECT_STATUSES,
  EMPLOYMENT_STATUSES,
  OPEN_TASK_STATUSES,
  PERMISSIONS,
  PROJECT_STATUSES,
  hasPermission,
} from '@omar/shared';
import { Activity } from '../models/Activity.js';
import { Attendance } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { Notification } from '../models/Notification.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { toActivity, toAttendance, toEmployeeDetail, toNotification, toProject, toTask } from '../presenters/index.js';
import { employeeIdOf } from './scope.service.js';

function projectFilter(scope) {
  if (scope.level === 'company') return {};
  return { _id: { $in: scope.projectIds } };
}

export async function getOverview(user, scope, localDate) {
  const employeeFilter = { employmentStatus: EMPLOYMENT_STATUSES.ACTIVE };
  if (scope.level !== 'company') employeeFilter._id = { $in: scope.directoryIds };
  const totalEmployees = await Employee.countDocuments(employeeFilter);

  const attendanceFilter = { localDate };
  if (scope.level !== 'company') attendanceFilter.employee = { $in: scope.directoryIds };
  const attendance = await Attendance.find(attendanceFilter)
    .select('status employee checkInAt')
    .populate('employee', 'firstName lastName employeeCode jobTitle')
    .sort({ checkInAt: -1 });
  const present = attendance.length;
  const checkedIn = attendance.filter((record) => record.status === 'checked_in').length;
  const checkedOut = attendance.filter((record) => record.status === 'checked_out').length;

  const projectsFilter = projectFilter(scope);
  const [activeProjects, completedProjects] = await Promise.all([
    Project.countDocuments({ ...projectsFilter, status: { $in: ACTIVE_PROJECT_STATUSES } }),
    Project.countDocuments({ ...projectsFilter, status: PROJECT_STATUSES.COMPLETED }),
  ]);

  const taskFilter = { status: { $in: OPEN_TASK_STATUSES } };
  const seesOwnTasks = scope.level !== 'company' && !hasPermission(user.role, PERMISSIONS.ASSIGN_TASKS);
  if (seesOwnTasks) taskFilter.assignedEmployees = scope.employeeId;
  else if (scope.level !== 'company') taskFilter.project = { $in: scope.projectIds };
  const [pendingTasks, taskStatusRows] = await Promise.all([
    Task.countDocuments(taskFilter),
    Task.aggregate([
      { $match: taskFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);
  const tasksByStatus = { todo: 0, in_progress: 0, blocked: 0 };
  for (const row of taskStatusRows) {
    if (Object.prototype.hasOwnProperty.call(tasksByStatus, row._id)) tasksByStatus[row._id] = row.count;
  }

  let activityFilter = {};
  if (scope.level !== 'company') {
    const actors = await User.find({ employee: { $in: scope.directoryIds } }).select('_id');
    activityFilter = { actor: { $in: actors.map((actor) => actor._id) } };
  }
  const [activities, progressProjects, assignedTaskRows] = await Promise.all([
    Activity.find(activityFilter).sort({ createdAt: -1 }).limit(8),
    Project.find({
      ...projectsFilter,
      status: { $in: [...ACTIVE_PROJECT_STATUSES, PROJECT_STATUSES.ON_HOLD] },
    })
      .sort({ updatedAt: -1 })
      .limit(6)
      .select('title progress status projectCode manager assignedTeam')
      .populate('manager', 'firstName lastName')
      .populate({ path: 'assignedTeam', select: 'leader', populate: { path: 'leader', select: 'firstName lastName' } }),
    seesOwnTasks
      ? Task.find({ assignedEmployees: scope.employeeId })
        .populate('project', 'title projectCode')
        .sort({ dueDate: 1, createdAt: -1 })
        .limit(8)
      : [],
  ]);

  return {
    scope: scope.level,
    date: localDate,
    employees: { total: totalEmployees, present, absent: Math.max(totalEmployees - present, 0) },
    projects: { active: activeProjects, completed: completedProjects },
    tasks: { pending: pendingTasks, byStatus: tasksByStatus },
    attendanceSummary: { date: localDate, present, absent: Math.max(totalEmployees - present, 0), checkedIn, checkedOut },
    onSite: attendance.slice(0, 6).flatMap((record) => {
      if (!record.employee?.firstName) return [];
      return [{
        id: String(record._id),
        name: `${record.employee.firstName} ${record.employee.lastName}`.trim(),
        employeeCode: record.employee.employeeCode,
        jobTitle: record.employee.jobTitle,
        status: record.status,
        checkInAt: record.checkInAt,
        checkInSite: record.checkInSiteTitle
          ? { title: record.checkInSiteTitle, projectCode: record.checkInSiteCode }
          : null,
      }];
    }),
    recentActivities: activities.map(toActivity),
    projectProgress: progressProjects.map((project) => ({
      id: String(project._id),
      title: project.title,
      projectCode: project.projectCode,
      status: project.status,
      progress: project.progress ?? 0,
      manager: project.manager?.firstName
        ? { firstName: project.manager.firstName, lastName: project.manager.lastName }
        : null,
      teamLeader: project.assignedTeam?.leader?.firstName
        ? { firstName: project.assignedTeam.leader.firstName, lastName: project.assignedTeam.leader.lastName }
        : null,
    })),
    assignedTasks: assignedTaskRows.map((task) => ({
      id: String(task._id),
      title: task.title,
      status: task.status,
      dueDate: task.dueDate || null,
      project: task.project?.title
        ? { title: task.project.title, projectCode: task.project.projectCode }
        : null,
    })),
  };
}

export async function getHome(user, scope, localDate) {
  const employeeId = employeeIdOf(user);
  const employee = employeeId ? await Employee.findById(employeeId) : null;
  const [attendance, tasks, projects, notifications] = await Promise.all([
    employee ? Attendance.findOne({ employee: employee._id, localDate }) : null,
    employee
      ? Task.find({ assignedEmployees: employee._id, status: { $in: OPEN_TASK_STATUSES } })
        .populate('project', 'title projectCode')
        .sort({ dueDate: 1, createdAt: -1 })
        .limit(5)
      : [],
    Project.find(scope.level === 'company' ? {} : { _id: { $in: scope.projectIds } })
      .populate('assignedTeam', 'name')
      .populate('client', 'name')
      .sort({ updatedAt: -1 })
      .limit(3),
    Notification.find({ recipient: user._id }).sort({ createdAt: -1 }).limit(5),
  ]);
  return {
    scope: scope.level,
    employee: toEmployeeDetail(employee),
    attendance: toAttendance(attendance),
    tasks: tasks.map((task) => toTask(task, scope)),
    projects: projects.map(toProject),
    notifications: notifications.map(toNotification),
  };
}
