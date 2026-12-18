// pm2 process file: `npm run up` starts the game server and an ngrok tunnel to it.
module.exports = {
  apps: [
    {
      name: 'hop-qua-game',
      script: 'server/node-server.mjs',
      cwd: __dirname,
      env: { PORT: 3006, CLASS_NAME: process.env.CLASS_NAME || '' },
      autorestart: true,
      max_restarts: 20,
      time: true,
    },
    {
      name: 'hop-qua-ngrok',
      script: 'ngrok',
      args: ['http', '3006', '--log', 'stdout'].concat(process.env.NGROK_DOMAIN ? ['--url', process.env.NGROK_DOMAIN] : []),
      interpreter: 'none',
      autorestart: true,
      time: true,
    },
  ],
};
