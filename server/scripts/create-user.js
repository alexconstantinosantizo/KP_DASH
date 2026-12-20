import 'dotenv/config';
import mysql from 'mysql2/promise';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { stdin as input, stdout as output } from 'node:process';

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  charset: 'utf8mb4',
});

function askHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!input.isTTY || typeof input.setRawMode !== 'function') {
      reject(new Error('Abre PowerShell o Windows Terminal interactivo para capturar la contraseña de forma oculta.'));
      return;
    }

    readline.emitKeypressEvents(input);
    let value = '';
    let finished = false;

    const finish = (error) => {
      if (finished) return;
      finished = true;
      input.removeListener('keypress', onKeypress);
      input.setRawMode(false);
      input.pause();
      output.write('\n');
      if (error) reject(error);
      else resolve(value);
    };

    const onKeypress = (str, key = {}) => {
      if (key.ctrl && key.name === 'c') {
        finish(new Error('Operación cancelada.'));
        return;
      }
      if (key.name === 'return' || key.name === 'enter') {
        finish();
        return;
      }
      if (key.name === 'backspace') {
        if (value.length) {
          const chars = Array.from(value);
          chars.pop();
          value = chars.join('');
          output.write('\b \b');
        }
        return;
      }
      if (str && !key.ctrl && !key.meta && !key.name?.startsWith('delete')) {
        value += str;
        output.write('*'.repeat(Array.from(str).length));
      }
    };

    output.write(prompt);
    input.setRawMode(true);
    input.resume();
    input.on('keypress', onKeypress);
  });
}

try {
  const email = (process.argv[2] || '').trim().toLowerCase();
  const name = (process.argv[3] || '').trim();
  const role = process.argv[4];

  if (!email || !name || !['keepcash_admin', 'provider_user'].includes(role)) {
    console.error('Uso: npm run user:create -- correo nombre "keepcash_admin|provider_user"');
    process.exitCode = 1;
  } else {
    const password = await askHidden('Crea una contraseña (mínimo 12 caracteres; no se mostrará): ');
    if (password.length < 12) throw new Error('La contraseña debe tener al menos 12 caracteres.');

    const salt = crypto.randomBytes(16).toString('hex');
    const key = crypto.scryptSync(password, salt, 64).toString('hex');
    let providerId = null;

    if (role === 'provider_user') {
      const [providers] = await db.query(
        "SELECT id FROM providers WHERE email='proveedores.rk@keepcash.com' LIMIT 1"
      );
      if (!providers.length) {
        throw new Error('No existe el proveedor RK en la base de datos. Inicia la API una vez y vuelve a ejecutar este comando.');
      }
      providerId = providers[0].id;
    }

    await db.query(
      'INSERT INTO users(provider_id,full_name,email,password_hash,role,is_active) VALUES(?,?,?,?,?,TRUE) ON DUPLICATE KEY UPDATE provider_id=VALUES(provider_id),full_name=VALUES(full_name),password_hash=VALUES(password_hash),role=VALUES(role),is_active=TRUE',
      [providerId, name, email, 'scrypt$' + salt + '$' + key, role]
    );
    console.log('Cuenta creada/actualizada:', email, 'rol:', role);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
