const mysql = require('mysql2/promise');
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'db',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'tehtextil',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tehtextil',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  timezone: 'Z'
});
async function query(sql, params) { const [rows] = await pool.query(sql, params || []); return rows; }
async function getConnection() { return pool.getConnection(); }
module.exports = { pool, query, getConnection };
