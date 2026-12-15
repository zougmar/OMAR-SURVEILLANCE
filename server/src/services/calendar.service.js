import { EMPLOYMENT_STATUSES, ERROR_CODES, ROLES } from '@omar/shared';
import { Attendance } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { Task } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';
import { serverLocalDate } from '../utils/tokens.js';

function assertOwner(user) {
  if (user.role !== ROLES.OWNER) {
    throw new ApiError(403, 'You do not have permission to perform this action', ERROR_CODES.FORBIDDEN);
  }
}

function monthBounds(month) {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  const year = Number(match?.[1]);
  const monthNumber = Number(match?.[2]);
  if (!year || monthNumber < 1 || monthNumber > 12) {
    throw new ApiError(400, 'Invalid month', ERROR_CODES.VALIDATION_ERROR);
  }
  const start = new Date(year, monthNumber - 1, 1);
  const end = new Date(year, monthNumber, 1);
  const days = new Date(year, monthNumber, 0).getDate();
  const dates = Array.from({ length: days }, (_, index) => {
    const day = String(index + 1).padStart(2, '0');
    return `${month}-${day}`;
  });
  return { start, end, dates };
}

function personName(employee) {
  return `${employee.firstName} ${employee.lastName}`.trim();
}

export async function getCalendar(user, month) {
  assertOwner(user);
  const { start, end, dates } = monthBounds(month);
  const today = serverLocalDate();
  const [employees, attendance, tasks] = await Promise.all([
    Employee.countDocuments({ employmentStatus: EMPLOYMENT_STATUSES.ACTIVE }),
    Attendance.find({
      localDate: { $gte: dates[0], $lte: dates[dates.length - 1] },
    }).select('localDate status'),
    Task.find({ dueDate: { $gte: start, $lt: end } }).select('dueDate'),
  ]);
  const presentByDay = new Map();
  const checkedInByDay = new Map();
  for (const record of attendance) {
    presentByDay.set(record.localDate, (presentByDay.get(record.localDate) || 0) + 1);
    if (record.status === 'checked_in') {
      checkedInByDay.set(record.localDate, (checkedInByDay.get(record.localDate) || 0) + 1);
    }
  }
  const tasksByDay = new Map();
  for (const task of tasks) {
    if (!task.dueDate) continue;
    const key = serverLocalDate(task.dueDate);
    if (!key.startsWith(month)) continue;
    tasksByDay.set(key, (tasksByDay.get(key) || 0) + 1);
  }
  return {
    month,
    employeeTotal: employees,
    days: dates.map((date) => {
      const present = presentByDay.get(date) || 0;
      return {
        date,
        tasks: tasksByDay.get(date) || 0,
        present,
        checkedIn: checkedInByDay.get(date) || 0,
        checkedOut: Math.max(present - (checkedInByDay.get(date) || 0), 0),
        notRecorded: date > today ? null : Math.max(employees - present, 0),
      };
    }),
  };
}

export async function getCalendarDay(user, date) {
  assertOwner(user);
  const [year, monthNumber, day] = date.split('-').map(Number);
  const start = new Date(year, monthNumber - 1, day);
  const end = new Date(year, monthNumber - 1, day + 1);
  const [employees, attendance, tasks] = await Promise.all([
    Employee.find({ employmentStatus: EMPLOYMENT_STATUSES.ACTIVE })
      .select('firstName lastName employeeCode jobTitle')
      .sort({ firstName: 1, lastName: 1 }),
    Attendance.find({ localDate: date })
      .select('employee status checkInAt checkOutAt checkInSiteTitle checkInSiteCode'),
    Task.find({ dueDate: { $gte: start, $lt: end } })
      .populate('project', 'title projectCode')
      .populate('assignedEmployees', 'firstName lastName employeeCode')
      .sort({ title: 1 }),
  ]);
  const attendanceByEmployee = new Map(attendance.map((record) => [String(record.employee), record]));
  return {
    date,
    tasks: tasks
      .filter((task) => task.dueDate && serverLocalDate(task.dueDate) === date)
      .map((task) => ({
        id: String(task._id),
        title: task.title,
        status: task.status,
        priority: task.priority,
        project: task.project?.title
          ? { title: task.project.title, projectCode: task.project.projectCode }
          : null,
        assignees: (task.assignedEmployees || []).filter((employee) => employee?.firstName).map((employee) => ({
          id: String(employee._id),
          name: personName(employee),
          employeeCode: employee.employeeCode,
        })),
      })),
    employees: employees.map((employee) => {
      const record = attendanceByEmployee.get(String(employee._id));
      return {
        id: String(employee._id),
        name: personName(employee),
        employeeCode: employee.employeeCode,
        jobTitle: employee.jobTitle,
        attendanceStatus: record?.status || null,
        checkInAt: record?.checkInAt || null,
        checkOutAt: record?.checkOutAt || null,
        site: record?.checkInSiteTitle
          ? { title: record.checkInSiteTitle, projectCode: record.checkInSiteCode }
          : null,
      };
    }),
  };
}
