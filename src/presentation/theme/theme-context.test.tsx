import { act, fireEvent, render } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { Pressable, Text } from 'react-native';
import { ThemeProvider, useTheme } from './theme-context';

function ThemeProbe() {
  const { colorScheme, themeMode, colors, setThemeMode } = useTheme();
  return (
    <>
      <Text testID="scheme">{colorScheme}</Text>
      <Text testID="mode">{themeMode}</Text>
      <Text testID="surface">{colors.surface}</Text>
      <Pressable accessibilityRole="button" onPress={() => setThemeMode('dark')}>
        <Text>Dark</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setThemeMode('light')}>
        <Text>Light</Text>
      </Pressable>
    </>
  );
}

describe('ThemeProvider', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('follows device color scheme in system mode', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    const { getByTestId } = await render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(getByTestId('scheme').props.children).toBe('dark');
    expect(getByTestId('surface').props.children).toBe('#141310');
  });

  it('allows overriding theme mode and notifies callback', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
    const onChange = jest.fn();
    const { getByTestId, getByText } = await render(
      <ThemeProvider initialThemeMode="system" onThemeModeChange={onChange}>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(getByTestId('surface').props.children).toBe('#FDF9F3');

    await act(async () => {
      fireEvent.press(getByText('Dark'));
    });
    expect(getByTestId('scheme').props.children).toBe('dark');
    expect(getByTestId('surface').props.children).toBe('#141310');
    expect(onChange).toHaveBeenCalledWith('dark');

    await act(async () => {
      fireEvent.press(getByText('Light'));
    });
    expect(getByTestId('scheme').props.children).toBe('light');
    expect(onChange).toHaveBeenCalledWith('light');
  });
});
