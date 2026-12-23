import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';

import { DEFAULT_TASK_LIST, TASK_STATUS_FILTERS } from '@repo/core/tasks';

const PARSERS = {
  status: parseAsStringLiteral(TASK_STATUS_FILTERS.map(({ key }) => key)).withDefault(
    DEFAULT_TASK_LIST.status,
  ),
  search: parseAsString.withDefault(DEFAULT_TASK_LIST.search),
};

/** The task list's filters, kept in the URL so back, reload and a shared link reopen the list as
 * it was. The URL is replaced in place: a filter change is not a page to go back to. */
export function useTaskListUrl() {
  const [list, setList] = useQueryStates(PARSERS, { history: 'replace', urlKeys: { search: 'q' } });
  return { list, update: (patch: Parameters<typeof setList>[0]) => void setList(patch) };
}
