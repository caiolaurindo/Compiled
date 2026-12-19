const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export const isValidLogin = (login: string) => LOGIN_RE.test(login);
