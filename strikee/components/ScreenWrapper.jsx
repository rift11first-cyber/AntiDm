import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';

const ScreenWrapper = ({ children, isScrollable = false, style }) => {
  return (
    <View style={[styles.wrapper, style]}>
      {isScrollable ? (
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          {children}
        </ScrollView>
      ) : (
        <View style={styles.content}>{children}</View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#fff', // Default background color for wrapper
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
});

export default ScreenWrapper;
