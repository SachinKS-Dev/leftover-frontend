import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { subscribeLogs, clearLogs } from '../utils/logStore';

const LogOverlay = ({ visible = false, onClose }) => {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const unsub = subscribeLogs(setLogs);
    return unsub;
  }, []);

  if (!visible) return null;

  return (
    <View style={styles.container} pointerEvents="box-none">
      <View style={styles.panel}>
        <View style={styles.header}>
          <Text style={styles.title}>Live Logs</Text>
          <View style={styles.headerButtons}>
            <TouchableOpacity onPress={clearLogs} style={styles.btn}><Text style={styles.btnText}>Clear</Text></TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={[styles.btn, styles.close]}><Text style={styles.btnText}>Close</Text></TouchableOpacity>
          </View>
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {logs.map((line, idx) => (
            <Text key={idx} style={styles.line}>{line}</Text>
          ))}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
    justifyContent: 'flex-end',
  },
  panel: {
    backgroundColor: 'rgba(0,0,0,0.85)',
    maxHeight: '50%',
    paddingTop: 8,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  title: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  btn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#2E7D32',
    borderRadius: 6,
    marginLeft: 8,
  },
  close: {
    backgroundColor: '#9E9E9E',
  },
  btnText: {
    color: '#fff',
    fontSize: 12,
  },
  scroll: {
    paddingHorizontal: 12,
  },
  scrollContent: {
    paddingBottom: 12,
  },
  line: {
    color: '#E0E0E0',
    fontSize: 12,
    marginBottom: 6,
    fontFamily: 'monospace',
  },
});

export default LogOverlay;


