import { createAuth0Client } from '@actfan/shared/auth';

// Shared with every actfansports app so they all read the one session cookie.
export const auth0 = createAuth0Client();
