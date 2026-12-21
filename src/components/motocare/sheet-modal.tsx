import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import { type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type SheetModalProps = {
  visible: boolean;
  judul: string;
  onClose: () => void;
  children: ReactNode;
};

// Panel yang muncul dari bawah layar, dipakai oleh form tambah servis & perbarui kilometer
export function SheetModal({ visible, judul, onClose, children }: SheetModalProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.latar}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Area gelap di atas panel: ketuk untuk menutup */}
        <Pressable style={styles.areaTutup} onPress={onClose} />

        <View style={[styles.panel, { backgroundColor: colors.card }]} >
          <View style={styles.header}>
            <Text style={[styles.judul, { color: colors.text }]}>{judul}</Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={[styles.tombolTutup, { backgroundColor: colors.mutedSurface }]}
              accessibilityLabel="Tutup">
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={styles.isi}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (c: MotoPalette) => StyleSheet.create({
  latar: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: c.overlay,
  },
  areaTutup: {
    flex: 1,
  },
  panel: {
    backgroundColor: c.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: c.border,
    maxHeight: '85%',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  judul: {
    fontSize: 20,
    fontWeight: '700',
    color: c.text,
  },
  tombolTutup: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  isi: {
    gap: 16,
  },
});
