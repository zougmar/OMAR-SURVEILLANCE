import { ERROR_CODES, isNearLocalToday } from '@omar/shared';
import { DailyReport } from '../models/DailyReport.js';
import { Employee } from '../models/Employee.js';
import { toDailyReport } from '../presenters/index.js';
import { ApiError } from '../utils/ApiError.js';
import { recordActivity } from './activity.service.js';

export async function submitDailyReport(user, scope, input) {
  if (!scope.employeeId) {
    throw new ApiError(404, 'Employee profile not found', ERROR_CODES.NOT_FOUND);
  }
  if (!isNearLocalToday(input.localDate)) {
    throw new ApiError(400, 'Report date is outside the allowed window', ERROR_CODES.VALIDATION_ERROR);
  }
  const employee = await Employee.findById(scope.employeeId).select('team');
  const report = await DailyReport.findOneAndUpdate(
    { employee: scope.employeeId, localDate: input.localDate },
    {
      $set: {
        author: user._id,
        team: employee?.team || null,
        summary: input.summary,
        blockers: input.blockers || '',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  await recordActivity({
    type: 'report.submitted',
    actorId: user._id,
    messageKey: 'activity.report.submitted',
    params: {},
  });
  return toDailyReport(report);
}

export async function todaysReport(scope, localDate) {
  if (!scope.employeeId) return null;
  const report = await DailyReport.findOne({ employee: scope.employeeId, localDate });
  return toDailyReport(report);
}
