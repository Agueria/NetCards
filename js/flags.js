// flags.js - one-bit settings ("the iPhone hint was dismissed", "the starter deck was added") in localStorage.
// localStorage can throw (private browsing, storage disabled), so both helpers are guarded:
// a flag that cannot be stored simply counts as "not set".
export function readFlag(key) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function writeFlag(key) {
  try {
    localStorage.setItem(key, '1');
  } catch {
    // private mode or storage disabled: the flag simply does not persist
  }
}
