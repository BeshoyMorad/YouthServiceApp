import React, { useState, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { AppText } from './AppText';

export interface DropdownItem {
  label: string;
  value: string | number;
  badge?: string;
  sublabel?: string;
}

export interface AppDropdownPickerProps {
  items: DropdownItem[];
  value?: string | number;
  onSelect: (value: string | number) => void;
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  error?: string;
  containerStyle?: ViewStyle;
  disabled?: boolean;
}

export const AppDropdownPicker: React.FC<AppDropdownPickerProps> = ({
  items,
  value,
  onSelect,
  label,
  placeholder = 'اختر من القائمة...',
  searchPlaceholder = 'بحث...',
  searchable,
  error,
  containerStyle,
  disabled = false,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedItem = useMemo(
    () => items.find((it) => String(it.value) === String(value)),
    [items, value]
  );

  const isSearchEnabled = searchable ?? items.length > 7;

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase().trim();
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        (it.sublabel && it.sublabel.toLowerCase().includes(q))
    );
  }, [items, searchQuery]);

  const handleSelect = (val: string | number) => {
    onSelect(val);
    setModalVisible(false);
    setSearchQuery('');
  };

  const handleClose = () => {
    setModalVisible(false);
    setSearchQuery('');
  };

  const hasError = !!error;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <AppText weight="semiBold" size={14} color={COLORS.textSecondary} style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
        style={[
          styles.triggerContainer,
          hasError && styles.triggerError,
          disabled && styles.disabled,
        ]}
      >
        <Ionicons name="list-outline" size={20} color={selectedItem ? COLORS.primary : COLORS.textMuted} />

        <View style={styles.textWrap}>
          {selectedItem ? (
            <View style={styles.selectedRow}>
              <AppText size={15} color={COLORS.textPrimary} weight="bold">
                {selectedItem.label}
              </AppText>
              {selectedItem.badge ? (
                <View style={styles.badge}>
                  <AppText size={11} color={COLORS.primary} weight="semiBold">
                    {selectedItem.badge}
                  </AppText>
                </View>
              ) : null}
            </View>
          ) : (
            <AppText size={15} color={COLORS.textMuted}>
              {placeholder}
            </AppText>
          )}
        </View>

        <Ionicons name="chevron-down" size={18} color={COLORS.textSecondary} />
      </TouchableOpacity>

      {hasError ? (
        <AppText size={12} color={COLORS.danger} style={styles.errorText}>
          {error}
        </AppText>
      ) : null}

      {/* Dropdown Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleClose}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={handleClose}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
              <AppText size={16} weight="bold" color={COLORS.textPrimary}>
                {label || placeholder}
              </AppText>
              <View style={{ width: 24 }} />
            </View>

            {/* Optional Search */}
            {isSearchEnabled && (
              <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder={searchPlaceholder}
                  placeholderTextColor={COLORS.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  textAlign="right"
                />
                {searchQuery.length > 0 ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>
            )}

            {/* List */}
            <FlatList
              data={filteredItems}
              keyExtractor={(item) => String(item.value)}
              keyboardShouldPersistTaps="handled"
              style={styles.list}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                const isSelected = String(item.value) === String(value);
                return (
                  <TouchableOpacity
                    style={[styles.itemRow, isSelected && styles.itemRowSelected]}
                    onPress={() => handleSelect(item.value)}
                    activeOpacity={0.7}
                  >
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                    ) : (
                      <View style={{ width: 20 }} />
                    )}

                    <View style={styles.itemTextWrap}>
                      <View style={styles.itemTitleRow}>
                        <AppText
                          size={15}
                          weight={isSelected ? 'bold' : 'regular'}
                          color={isSelected ? COLORS.primary : COLORS.textPrimary}
                        >
                          {item.label}
                        </AppText>
                        {item.badge ? (
                          <View style={styles.badge}>
                            <AppText size={11} color={COLORS.primary}>
                              {item.badge}
                            </AppText>
                          </View>
                        ) : null}
                      </View>
                      {item.sublabel ? (
                        <AppText size={12} color={COLORS.textSecondary}>
                          {item.sublabel}
                        </AppText>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <AppText size={14} color={COLORS.textMuted}>
                    لا توجد نتائج مطابقة
                  </AppText>
                </View>
              }
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 6,
    textAlign: 'right',
  },
  triggerContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    minHeight: 52,
    gap: 10,
  },
  triggerError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight + '20',
  },
  textWrap: {
    flex: 1,
    alignItems: 'flex-end',
  },
  selectedRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  errorText: {
    marginTop: 4,
    textAlign: 'right',
  },
  disabled: {
    opacity: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  closeBtn: {
    padding: 4,
  },
  searchBar: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 6,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Cairo_400Regular',
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  list: {
    maxHeight: 360,
  },
  listContent: {
    paddingVertical: 6,
  },
  itemRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  itemRowSelected: {
    backgroundColor: COLORS.primary + '0D',
  },
  itemTextWrap: {
    flex: 1,
    alignItems: 'flex-end',
    marginRight: 10,
  },
  itemTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  emptyWrap: {
    padding: 24,
    alignItems: 'center',
  },
});
