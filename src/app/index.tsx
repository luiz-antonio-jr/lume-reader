import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { LibraryScreen } from '@/presentation/screens/library/library-screen';

export default function IndexRoute() {
  const [refreshSignal, setRefreshSignal] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setRefreshSignal((prev) => prev + 1);
    }, []),
  );

  return <LibraryScreen refreshSignal={refreshSignal} />;
}
