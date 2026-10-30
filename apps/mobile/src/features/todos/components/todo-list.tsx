import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { DEFAULT_TODO_LIST, TODO_STATUS_FILTERS, useTodoList } from '@repo/core/todos';
import { useTranslation } from '@repo/i18n';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';

import { TodoComposer } from './todo-composer';
import { TodoItem } from './todo-item';

export function TodoList() {
  const { t } = useTranslation();
  const [list, setList] = useState(DEFAULT_TODO_LIST);
  const { todos, isPending, isError, isRefetching, refetch, fetchNextPage, hasNextPage } =
    useTodoList(list);
  const isSearching = list.search.trim() !== '';
  useRefreshOnFocus(refetch);

  return (
    <FlatList
      data={todos}
      keyExtractor={(todo) => todo.id}
      renderItem={({ item }) => <TodoItem todo={item} />}
      ItemSeparatorComponent={Separator}
      contentContainerClassName="pb-8"
      keyboardShouldPersistTaps="handled"
      onEndReached={() => {
        if (hasNextPage) void fetchNextPage();
      }}
      onEndReachedThreshold={0.5}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
      ListHeaderComponent={
        <View className="gap-4 p-4">
          <TodoComposer />
          <View className="flex-row gap-2">
            {TODO_STATUS_FILTERS.map(({ key }) => (
              <Button
                key={key}
                size="sm"
                variant={list.status === key ? 'secondary' : 'ghost'}
                onPress={() => setList({ ...list, status: key })}
              >
                <Text>{t(`todos.filters.${key}`)}</Text>
              </Button>
            ))}
          </View>
          <Input
            value={list.search}
            onChangeText={(search) => setList({ ...list, search })}
            placeholder={t('todos.search')}
            accessibilityLabel={t('todos.search')}
            autoCorrect={false}
            returnKeyType="search"
          />
        </View>
      }
      ListEmptyComponent={
        isPending ? (
          <View className="gap-2 px-4">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </View>
        ) : (
          <View className="items-center gap-3 p-8">
            <Text className="text-muted-foreground">
              {isError
                ? t('todos.loadError')
                : t(isSearching ? 'todos.noMatch.title' : 'todos.empty.title')}
            </Text>
            {isError && (
              <Button variant="outline" onPress={() => refetch()}>
                <Text>{t('common.retry')}</Text>
              </Button>
            )}
          </View>
        )
      }
    />
  );
}
