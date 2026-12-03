import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Keyboard, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { KeyboardAwareContext } from './KeyboardAwareContext';

// Keep form content visible on both platforms. Android uses `height` in
// addition to the app's resize window mode because RN recommends setting a
// behavior explicitly on both iOS and Android.
export function KeyboardAwareView({ children, style, ...props }) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[{ flex: 1 }, style]}
      {...props}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

export const KeyboardAwareScrollView = React.forwardRef(function KeyboardAwareScrollView({
  children,
  style,
  contentContainerStyle,
  onScroll,
  scrollEventThrottle,
  ...props
}, ref) {
  const scrollViewRef = useRef(null);
  const focusedInputRef = useRef(null);
  const scrollOffsetRef = useRef(0);
  const keyboardHeightRef = useRef(0);
  const keyboardTopRef = useRef(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  function setScrollViewRef(node) {
    scrollViewRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }

  function scrollFocusedInputIntoView() {
    const input = focusedInputRef.current;
    if (!input?.measureInWindow || !scrollViewRef.current) return;

    // Measure after the keyboard/window transition instead of relying only on
    // the native responder. On Android edge-to-edge, that responder can run
    // before the resized viewport is available and leave lower fields covered.
    scrollViewRef.current.measureInWindow((scrollX, scrollY, scrollWidth, scrollHeight) => {
      input.measureInWindow((x, y, width, height) => {
        const windowHeight = Dimensions.get('window').height;
        const keyboardTop = keyboardTopRef.current ?? (windowHeight - keyboardHeightRef.current);
        const bottomInset = Platform.OS === 'ios' ? 12 : 24;
        // The footer (for example, Add Product's Save button) is outside the
        // scroll view and moves above the keyboard. Use the scroll viewport's
        // bottom as an additional boundary so inputs never scroll underneath it.
        const viewportBottom = scrollY + scrollHeight;
        const keyboardBottom = Math.min(keyboardTop, windowHeight - keyboardHeightRef.current);
        const visibleBottom = Math.min(viewportBottom, keyboardBottom) - bottomInset;
        const overlap = y + height - visibleBottom;
        if (overlap > 0) {
          const nextOffset = Math.max(0, scrollOffsetRef.current + overlap);
          // Keep the ref in sync immediately so the several post-focus passes
          // do not accumulate the same offset before onScroll is delivered.
          scrollOffsetRef.current = nextOffset;
          scrollViewRef.current.scrollTo({ y: nextOffset, animated: true });
        }
      });
    });
  }

  function focusInput(input) {
    focusedInputRef.current = input;
    // The first pass handles an already-open keyboard; the later passes run
    // after Android has finished resizing the window for a newly opened one.
    requestAnimationFrame(scrollFocusedInputIntoView);
    setTimeout(scrollFocusedInputIntoView, 80);
    setTimeout(scrollFocusedInputIntoView, 180);
    setTimeout(scrollFocusedInputIntoView, 360);
  }

  useEffect(() => {
    const eventName = Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow';
    const showSubscription = Keyboard.addListener(eventName, (event) => {
      const nextHeight = event.endCoordinates?.height || 0;
      keyboardHeightRef.current = nextHeight;
      keyboardTopRef.current = event.endCoordinates?.screenY ?? (Dimensions.get('window').height - nextHeight);
      setKeyboardHeight(nextHeight);
      setTimeout(scrollFocusedInputIntoView, 50);
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      keyboardHeightRef.current = 0;
      keyboardTopRef.current = null;
      setKeyboardHeight(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const contextValue = useMemo(() => ({ focusInput }), []);
  const handleScroll = (event) => {
    scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
    onScroll?.(event);
  };

  const requestedBottomPadding = Array.isArray(contentContainerStyle)
    ? contentContainerStyle.reduce((padding, styleEntry) => padding + (Number(styleEntry?.paddingBottom) || 0), 0)
    : Number(contentContainerStyle?.paddingBottom) || 0;

  return (
    <KeyboardAwareContext.Provider value={contextValue}>
      <ScrollView
        ref={setScrollViewRef}
        {...props}
        style={[{ flex: 1 }, style]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        contentContainerStyle={[contentContainerStyle, { flexGrow: 1, paddingBottom: requestedBottomPadding + 32 + (Platform.OS === 'android' ? keyboardHeight : 0) }]}
        onScroll={handleScroll}
        scrollEventThrottle={scrollEventThrottle || 16}
      >
        {children}
      </ScrollView>
    </KeyboardAwareContext.Provider>
  );
});
