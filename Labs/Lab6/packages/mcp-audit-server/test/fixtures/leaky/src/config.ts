// FIXTURE — intentionally insecure code used by the check_env_leaks tests. Not real credentials.
export const awsAccessKeyId = 'AKIAIOSFODNN7EXAMPLE';
export const stripeSecret = 'q8Zr2LmP0vXw7KtY4nBe';
export const legacyApi = 'https://insta-clone-legacy.herokuapp.com/posts';

// These must NOT be reported:
export const fromEnv = process.env.API_KEY;
export const placeholder = { apiKey: 'fake-api-key-for-tests' };
