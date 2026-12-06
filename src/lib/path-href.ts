/** The main path, The Whole Story, lives at /path; every other at /paths/<id>. */
export const MAIN_PATH = "whole-story";

export const pathHref = (id: string) =>
  id === MAIN_PATH ? "/path" : `/paths/${id}`;
