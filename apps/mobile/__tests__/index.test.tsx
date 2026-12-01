import { render, screen } from '@testing-library/react-native';
import Home from '../app/index';

describe('Home', () => {
  it('renders the InterBooks Café title as an accessible header', async () => {
    await render(<Home />);

    expect(screen.getByRole('header', { name: 'InterBooks Café' })).toBeOnTheScreen();
  });

  it('tells developers where the real screens come from', async () => {
    await render(<Home />);

    expect(screen.getByText(/BKZ-17/)).toBeOnTheScreen();
  });
});
