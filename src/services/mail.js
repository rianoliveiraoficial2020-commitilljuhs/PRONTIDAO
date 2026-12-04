'use strict';

const { config } = require('../config');

let transport = null;

function getTransport() {
  if (!config.smtp.host) return null;
  if (!transport) {
    const nodemailer = require('nodemailer');
    transport = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.password },
    });
  }
  return transport;
}

// Envia e-mail; sem SMTP configurado, apenas registra no log (desenvolvimento).
async function sendMail(to, subject, text) {
  const t = getTransport();
  if (!t) {
    console.log(`[e-mail não enviado: SMTP ausente] Para: ${to} | ${subject}\n${text}`);
    return false;
  }
  try {
    await t.sendMail({ from: `Operação Aprovação <${config.smtp.from}>`, to, subject, text });
    return true;
  } catch (e) {
    console.error('Falha ao enviar e-mail:', e.message);
    return false;
  }
}

module.exports = { sendMail };
