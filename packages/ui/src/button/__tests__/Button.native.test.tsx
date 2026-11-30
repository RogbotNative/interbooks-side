// Mobile Button (React Native), run with jest-expo. The web version is tested in Button.test.tsx.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { colors } from '../../tokens';
import { Button } from '../Button.native';

const styleOf = (label: string) =>
  StyleSheet.flatten(screen.getByRole('button', { name: label }).props.style);

describe('Button (mobile)', () => {
  it('renders an accessible button named by its label', async () => {
    await render(<Button label="Get started" />);

    expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy();
    expect(screen.getByText('Get started')).toBeTruthy();
  });

  it('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is at least 44 pt tall (md) and 56 pt tall (lg)', async () => {
    await render(
      <>
        <Button label="Compact" />
        <Button label="Large" size="lg" />
      </>,
    );

    expect(styleOf('Compact').minHeight).toBe(44);
    expect(styleOf('Large').minHeight).toBe(56);
  });

  it('takes its colours from the tokens', async () => {
    await render(
      <>
        <Button label="Primary" />
        <Button label="Secondary" variant="secondary" />
      </>,
    );

    expect(styleOf('Primary').backgroundColor).toBe(colors.forest);
    expect(styleOf('Secondary').backgroundColor).toBe(colors.surface);
    expect(styleOf('Secondary').borderColor).toBe(colors.sand);
  });

  it('does not call onPress when disabled, and says so to screen readers (negative case)', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} disabled />);

    const button = screen.getByRole('button', { name: 'Save' });
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: false });
  });

  it('shows a spinner, reports busy and ignores presses while loading (negative case)', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} loading />);

    const button = screen.getByRole('button', { name: 'Save' });
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    expect(screen.getByTestId('button-spinner')).toBeTruthy();
  });
});
