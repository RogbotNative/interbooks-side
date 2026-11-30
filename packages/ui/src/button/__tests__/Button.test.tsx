// Web Button (admin). The mobile version is tested in Button.native.test.tsx.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../Button';

describe('Button (web)', () => {
  it('renders a real button named by its label', () => {
    render(<Button label="Get started" />);

    const button = screen.getByRole('button', { name: 'Get started' });
    expect(button).toHaveAttribute('type', 'button');
  });

  it('calls onPress when clicked', () => {
    const onPress = vi.fn();
    render(<Button label="Save" onPress={onPress} />);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('uses the primary token classes by default and the large size when asked', () => {
    render(<Button label="Place order" size="lg" />);

    const button = screen.getByRole('button', { name: 'Place order' });
    expect(button).toHaveClass(
      'bg-forest',
      'text-white',
      'min-h-14',
      'rounded-lg',
      'shadow-raised',
    );
  });

  it('uses the secondary token classes, 44 px tall, without the raised shadow', () => {
    render(<Button label="Extend 7 days" variant="secondary" />);

    const button = screen.getByRole('button', { name: 'Extend 7 days' });
    expect(button).toHaveClass('bg-surface', 'text-ink', 'border-sand', 'min-h-11', 'rounded-md');
    expect(button).not.toHaveClass('shadow-raised');
  });

  it('does not call onPress when disabled (negative case)', () => {
    const onPress = vi.fn();
    render(<Button label="Save" onPress={onPress} disabled />);

    const button = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows a spinner, reports busy and ignores clicks while loading (negative case)', () => {
    const onPress = vi.fn();
    const { container } = render(<Button label="Save" onPress={onPress} loading />);

    const button = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(button);

    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
    expect(container.querySelector('[data-spinner]')).not.toBeNull();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('can be a submit button and use an accessible name other than its label', () => {
    render(<Button label="Go" type="submit" accessibilityLabel="Submit address" />);

    expect(screen.getByRole('button', { name: 'Submit address' })).toHaveAttribute(
      'type',
      'submit',
    );
  });
});
