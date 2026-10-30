import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';

import { DEFAULT_TODO_LIST, TODO_STATUS_FILTERS } from '@repo/core/todos';

const PARSERS = {
  status: parseAsStringLiteral(TODO_STATUS_FILTERS.map(({ key }) => key)).withDefault(
    DEFAULT_TODO_LIST.status,
  ),
  search: parseAsString.withDefault(DEFAULT_TODO_LIST.search),
};

/** The todo list's filters, kept in the URL so back, reload and a shared link reopen the list as
 * it was. The URL is replaced in place: a filter change is not a page to go back to. */
export function useTodoListUrl() {
  const [list, setList] = useQueryStates(PARSERS, { history: 'replace', urlKeys: { search: 'q' } });
  return { list, update: (patch: Parameters<typeof setList>[0]) => void setList(patch) };
}
