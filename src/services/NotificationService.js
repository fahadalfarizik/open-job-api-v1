import nodemailer from 'nodemailer';
import pool from '../config/database.js';

class NotificationService {
  constructor() {
    const options = {
      host: process.env.MAIL_HOST || '127.0.0.1',
      port: Number(process.env.MAIL_PORT || 1025),
      secure: Number(process.env.MAIL_PORT) === 465,
    };

    if (process.env.MAIL_USER && process.env.MAIL_PASSWORD) {
      options.auth = {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD,
      };
    }

    this._transporter = nodemailer.createTransport(options);
  }

  async verify() {
    await this._transporter.verify();
  }

  async sendApplicationNotification(applicationId) {
    const result = await pool.query(`
      SELECT
        a.id AS application_id,
        a.created_at AS application_date,
        applicant.fullname AS applicant_name,
        applicant.email AS applicant_email,
        owner.fullname AS owner_name,
        owner.email AS owner_email,
        j.title AS job_title,
        c.name AS company_name
      FROM applications a
      JOIN users applicant ON applicant.id = a.user_id
      JOIN jobs j ON j.id = a.job_id
      JOIN companies c ON c.id = j.company_id
      LEFT JOIN users owner ON owner.id = j.owner_id
      WHERE a.id = $1
    `, [applicationId]);

    if (!result.rows.length) {
      console.log('Application no longer exists:', applicationId);
      return;
    }

    const data = result.rows[0];

    if (!data.owner_email) {
      console.log('Job owner unavailable:', applicationId);
      return;
    }

    await this._transporter.sendMail({
      from: process.env.MAIL_FROM
        || process.env.MAIL_USER
        || 'no-reply@openjob.local',
      to: data.owner_email,
      subject: `Lamaran baru - ${data.job_title}`,
      text: [
        `Halo ${data.owner_name},`,
        '',
        'Anda menerima lamaran pekerjaan baru.',
        '',
        `Perusahaan: ${data.company_name}`,
        `Lowongan: ${data.job_title}`,
        `Nama pelamar: ${data.applicant_name}`,
        `Email pelamar: ${data.applicant_email}`,
        `Tanggal lamaran: ${data.application_date}`,
        `ID lamaran: ${data.application_id}`,
        '',
        'OpenJob Notification Service',
      ].join('\n'),
    });

    console.log('Notification sent:', applicationId);
  }
}

export default new NotificationService();


