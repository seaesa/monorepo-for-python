import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { DEFAULT_TASK_LIST, TASK_STATUS_FILTERS, useTaskList } from '@repo/core/tasks';
import { useTranslation } from '@repo/i18n';

import { Text } from '@/components/design-system/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useRefreshOnFocus } from '@/hooks/use-refresh-on-focus';

import { TaskComposer } from './task-composer';
import { TaskItem } from './task-item';

export function TaskList() {
  const { t } = useTranslation();
  const [list, setList] = useState(DEFAULT_TASK_LIST);
  const { tasks, isPending, isError, isRefetching, refetch, fetchNextPage, hasNextPage } =
    useTaskList(list);
  const isSearching = list.search.trim() !== '';
  useRefreshOnFocus(refetch);

  return (
    <FlatList
      data={tasks}
      keyExtractor={(task) => task.id}
      renderItem={({ item }) => <TaskItem task={item} />}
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
          <TaskComposer />
          <View className="flex-row flex-wrap gap-2">
            {TASK_STATUS_FILTERS.map(({ key }) => (
              <Button
                key={key}
                size="sm"
                variant={list.status === key ? 'secondary' : 'ghost'}
                onPress={() => setList({ ...list, status: key })}
              >
                <Text>{t(key === 'all' ? 'tasks.filters.all' : `tasks.statuses.${key}`)}</Text>
              </Button>
            ))}
          </View>
          <Input
            value={list.search}
            onChangeText={(search) => setList({ ...list, search })}
            placeholder={t('tasks.search')}
            accessibilityLabel={t('tasks.search')}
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
            <Text tone="muted">
              {isError
                ? t('tasks.loadError')
                : t(isSearching ? 'tasks.noMatch.title' : 'tasks.empty.title')}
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
