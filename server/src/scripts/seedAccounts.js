import { ROLES, emailSchema, passwordSchema, phoneSchema } from '@omar/shared';
import { assertRuntimeEnv } from '../config/env.js';
import { connectDb, disconnectDb } from '../config/db.js';
import { User } from '../models/User.js';
import { createEmployee } from '../services/employee.service.js';
import { logger } from '../utils/logger.js';

const ACCOUNTS = {
  OWNER: {
    prefix: 'OWNER',
    role: ROLES.OWNER,
    label: 'owner',
    jobTitle: 'Owner',
    uniqueRole: true,
  },
  ADMIN: {
    prefix: 'ADMIN',
    role: ROLES.ADMIN,
    label: 'admin',
    jobTitle: 'Administrateur',
    uniqueRole: false,
  },
  EMPLOYEE: {
    prefix: 'EMPLOYEE',
    role: ROLES.TECHNICIAN,
    label: 'employee',
    jobTitle: 'Technicien',
    uniqueRole: false,
  },
};

function readAccount(spec) {
  const required = ['EMAIL', 'PASSWORD', 'FIRST_NAME', 'LAST_NAME', 'PHONE'].map((field) => `${spec.prefix}_${field}`);
  const missing = required.filter((name) => !String(process.env[name] || '').trim());
  if (missing.length) {
    throw new Error(`Set ${missing.join(', ')} before creating the ${spec.label}.`);
  }
  const value = (field) => String(process.env[`${spec.prefix}_${field}`] || '').trim();
  return {
    email: emailSchema.parse(value('EMAIL')),
    password: passwordSchema.parse(value('PASSWORD')),
    firstName: value('FIRST_NAME'),
    lastName: value('LAST_NAME'),
    phone: phoneSchema.parse(value('PHONE')),
    jobTitle: value('JOB_TITLE') || spec.jobTitle,
  };
}

async function seedOne(spec) {
  const input = readAccount(spec);
  if (spec.uniqueRole) {
    const existingRole = await User.findOne({ role: spec.role }).select('_id email');
    if (existingRole) {
      logger.info(`A ${spec.label} account already exists. No changes were made.`);
      return;
    }
  }
  const existingEmail = await User.findOne({ email: input.email }).select('_id');
  if (existingEmail) {
    logger.info(`${spec.label} account already exists for ${input.email}. No changes were made.`);
    return;
  }
  const employee = await createEmployee(
    { role: ROLES.OWNER },
    {
      ...input,
      role: spec.role,
      employmentStatus: 'active',
      hireDate: new Date(),
      preferredLanguage: 'fr',
      teamId: null,
    },
  );
  logger.info(`${spec.label} account created for ${employee.email} (${employee.employeeCode}).`);
}

export async function seedAccounts(keys) {
  assertRuntimeEnv();
  const specs = keys.map((key) => {
    const spec = ACCOUNTS[key];
    if (!spec) throw new Error(`Unknown seed account: ${key}`);
    return spec;
  });
  await connectDb();
  try {
    for (const spec of specs) {
      await seedOne(spec);
    }
  } finally {
    await disconnectDb();
  }
}

export async function runSeed(keys) {
  try {
    await seedAccounts(keys);
  } catch (error) {
    const message = error?.issues
      ? 'Account details are invalid. Check the email, phone, and password policy.'
      : error.message;
    logger.error(message);
    process.exitCode = 1;
    await disconnectDb().catch(() => {});
  }
}
