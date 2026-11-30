import { act, renderHook } from '@testing-library/react';
import { useDelayedFlag } from './useDelayedFlag';

describe('useDelayedFlag', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('stays false until the delay has passed', () => {
    const { result } = renderHook(() => useDelayedFlag(true, 300));
    expect(result.current).toBe(false);
    act(() => jest.advanceTimersByTime(299));
    expect(result.current).toBe(false);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe(true);
  });

  it('uses 300 ms by default', () => {
    const { result } = renderHook(() => useDelayedFlag(true));
    act(() => jest.advanceTimersByTime(300));
    expect(result.current).toBe(true);
  });

  it('never turns true when active ends before the delay', () => {
    const { result, rerender } = renderHook(({ active }) => useDelayedFlag(active), {
      initialProps: { active: true },
    });
    act(() => jest.advanceTimersByTime(200));
    rerender({ active: false });
    act(() => jest.advanceTimersByTime(500));
    expect(result.current).toBe(false);
  });

  it('starts over when it becomes active again', () => {
    const { result, rerender } = renderHook(({ active }) => useDelayedFlag(active), {
      initialProps: { active: true },
    });
    act(() => jest.advanceTimersByTime(300));
    rerender({ active: false });
    expect(result.current).toBe(false);
    rerender({ active: true });
    expect(result.current).toBe(false);
    act(() => jest.advanceTimersByTime(300));
    expect(result.current).toBe(true);
  });
});
