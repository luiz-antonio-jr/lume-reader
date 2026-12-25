import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@/presentation/theme/theme-context';
import { LumeSlider } from './lume-slider';

describe('LumeSlider', () => {
  it('exposes adjustable accessibility value and handles increment/decrement actions', async () => {
    const onValueChange = jest.fn();
    const onSlidingComplete = jest.fn();

    const { getByLabelText } = await render(
      <ThemeProvider>
        <LumeSlider
          min={1}
          max={3}
          step={1}
          value={2}
          accessibilityLabel="Nível do tamanho da fonte"
          onValueChange={onValueChange}
          onSlidingComplete={onSlidingComplete}
        />
      </ThemeProvider>,
    );

    const slider = getByLabelText('Nível do tamanho da fonte');
    expect(slider.props.accessibilityValue).toEqual({ min: 1, max: 3, now: 2 });

    await act(async () => {
      fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    });
    expect(onValueChange).toHaveBeenCalledWith(3);
    expect(onSlidingComplete).toHaveBeenCalledWith(3);

    await act(async () => {
      fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    });
    expect(onValueChange).toHaveBeenCalledWith(1);
    expect(onSlidingComplete).toHaveBeenCalledWith(1);
  });
});
