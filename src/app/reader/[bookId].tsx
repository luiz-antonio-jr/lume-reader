import { useLocalSearchParams } from 'expo-router';
import { ReaderScreen } from '@/presentation/screens/reader/reader-screen';

export default function ReaderRoute() {
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  return <ReaderScreen bookId={bookId ?? ''} />;
}
