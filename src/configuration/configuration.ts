export default () => ({
  environment: process.env.ENVIRONMENT,
  logging: process.env.LOGGING?.trim() === 'true',
});
