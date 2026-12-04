import readline from 'node:readline';
import bcrypt from 'bcryptjs';

import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ROLES } from '../constants/index.js';
import { User } from '../models/user.model.js';

const BCRYPT_ROUNDS = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Creates the initial restaurant administrator account if none exists.
 * Exported for automated integration testing; never hardcodes credentials.
 */
export async function bootstrapAdmin({
  fullName = 'Urban Bites Admin',
  email,
  phone = '9999999999',
  password,
}) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const trimmedName = String(fullName || '').trim();
  const trimmedPhone = String(phone || '').trim();

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new Error('A valid ADMIN_EMAIL is required.');
  }

  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    !/[a-zA-Z]/.test(password) ||
    !/\d/.test(password)
  ) {
    throw new Error(
      'ADMIN_PASSWORD must be at least 8 characters and include both a letter and a number.'
    );
  }

  if (trimmedName.length < 2) {
    throw new Error('ADMIN_NAME must be at least 2 characters.');
  }

  const existingAdmin = await User.exists({ role: ROLES.ADMIN });
  if (existingAdmin) {
    throw new Error('An administrator account already exists. One-time bootstrap aborted.');
  }

  const existingEmail = await User.exists({ email: normalizedEmail });
  if (existingEmail) {
    throw new Error('A user with this email already exists. Cannot escalate existing account.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const admin = await User.create({
    fullName: trimmedName,
    email: normalizedEmail,
    phone: trimmedPhone,
    passwordHash,
    role: ROLES.ADMIN,
  });

  return admin.toJSON();
}

function promptLine(rl, question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    if (!hidden || !process.stdin.isTTY) {
      rl.question(question, (answer) => resolve(answer));
      return;
    }

    const onData = (char) => {
      const str = String(char);
      if (str === '\n' || str === '\r' || str === '\u0004') {
        process.stdin.removeListener('data', onData);
      } else {
        process.stdout.clearLine?.(0);
        process.stdout.cursorTo?.(0);
        process.stdout.write(question);
      }
    };

    process.stdin.on('data', onData);
    rl.question(question, (answer) => {
      process.stdin.removeListener('data', onData);
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function runCli() {
  let email = process.env.ADMIN_EMAIL;
  let password = process.env.ADMIN_PASSWORD;
  let fullName = process.env.ADMIN_NAME || 'Urban Bites Admin';
  let phone = process.env.ADMIN_PHONE || '9999999999';

  if (!email || !password) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    try {
      if (!email) {
        email = await promptLine(rl, 'Admin Email: ');
      }
      if (!password) {
        password = await promptLine(rl, 'Admin Password (min 8 chars, letter + number): ', {
          hidden: true,
        });
      }
      if (!process.env.ADMIN_NAME) {
        const enteredName = await promptLine(rl, 'Admin Full Name [Urban Bites Admin]: ');
        if (enteredName.trim()) fullName = enteredName.trim();
      }
      if (!process.env.ADMIN_PHONE) {
        const enteredPhone = await promptLine(rl, 'Admin Phone [9999999999]: ');
        if (enteredPhone.trim()) phone = enteredPhone.trim();
      }
    } finally {
      rl.close();
    }
  }

  await connectDatabase();
  try {
    const created = await bootstrapAdmin({ fullName, email, phone, password });
    console.log(`[bootstrap] Admin account created successfully for ${created.email}`);
  } finally {
    await disconnectDatabase();
  }
}

const isDirectExecution =
  process.argv[1] && import.meta.url === `file://${process.argv[1]}`;

if (isDirectExecution) {
  runCli().catch((err) => {
    console.error(`[bootstrap] Failed: ${err.message}`);
    process.exit(1);
  });
}
