import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  ActivityIndicator,
  Platform,
  Modal,
} from "react-native";
import Toast from "react-native-toast-message";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { createTicket } from "@/store/ticketSlice";
import { useAppDispatch, useAppSelector } from "@/store";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import CustomDropdown from "@/components/CustomDropdown";

const SERVICES = ["Plumbing", "Electrical", "Carpentry", "Gas", "Others"];

export default function CreateTicketScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { creating } = useAppSelector((state) => state.tickets);

  const [service, setService] = useState("Plumbing");
  const [description, setDescription] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ description?: string }>({});
  const [showImageModal, setShowImageModal] = useState(false);

  const pickImage = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Toast.show({
          type: "error",
          text1: "Permission Required",
          text2: "Sorry, we need camera roll permissions to upload images.",
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
      }
      setShowImageModal(false);
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to pick image",
      });
      console.error(error);
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();

      if (status !== "granted") {
        Toast.show({
          type: "error",
          text1: "Permission Required",
          text2: "Sorry, we need camera permissions to take photos.",
        });
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
      }
      setShowImageModal(false);
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to take photo",
      });
      console.error(error);
    }
  };

  const showImageOptions = () => {
    setShowImageModal(true);
  };

  const removeImage = () => {
    setImageUri(null);
  };

  const validate = (): boolean => {
    const newErrors: { description?: string } = {};

    if (!description.trim()) {
      newErrors.description = "Description is required";
    } else if (description.trim().length < 10) {
      newErrors.description = "Description must be at least 10 characters long";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }

    try {
      const formData: any = {
        service,
        description: description.trim(),
      };

      if (imageUri) {
        formData.image = {
          uri: imageUri,
          type: "image/jpeg",
          name: "ticket-image.jpg",
        };
      }

      await dispatch(createTicket(formData)).unwrap();

      Toast.show({
        type: "success",
        text1: "Success",
        text2: "Ticket created successfully!",
      });
      setTimeout(() => {
        router.back();
      }, 1500);
    } catch (error: any) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: error || "Failed to create ticket",
      });
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <Animated.View
          entering={FadeInDown.duration(600).springify()}
          style={styles.header}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            activeOpacity={0.8}
          >
            <FontAwesome name="chevron-left" size={16} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create New Ticket</Text>
          <View style={{ width: 44 }} />
        </Animated.View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            entering={FadeInUp.delay(100).duration(600).springify()}
            style={styles.card}
          >
            <CustomDropdown
              label="Service Type"
              data={SERVICES.map((svc) => ({ label: svc, value: svc }))}
              value={service}
              onSelect={(val) => setService(val)}
              placeholder="Select a Service"
            />
          </Animated.View>

          <Animated.View
            entering={FadeInUp.delay(200).duration(600).springify()}
            style={styles.card}
          >
            <Text style={styles.sectionTitle}>
              Description <Text style={{ color: "#EF4444" }}>*</Text>
            </Text>
            <View
              style={[
                styles.inputContainer,
                errors.description && styles.inputError,
              ]}
            >
              <TextInput
                style={styles.textarea}
                value={description}
                onChangeText={(text) => {
                  setDescription(text);
                  if (errors.description) {
                    setErrors({ ...errors, description: undefined });
                  }
                }}
                placeholder="Detailed description of the issue..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
            </View>
            {errors.description && (
              <Text style={styles.errorText}>{errors.description}</Text>
            )}
            <Text style={styles.helperText}>
              Minimum 10 characters required
            </Text>
          </Animated.View>

          <Animated.View
            entering={FadeInUp.delay(300).duration(600).springify()}
            style={styles.card}
          >
            <Text style={styles.sectionTitle}>
              Attach Image{" "}
              <Text style={{ color: "#9CA3AF", fontWeight: "normal" }}>
                (Optional)
              </Text>
            </Text>

            {imageUri ? (
              <View style={styles.imagePreviewContainer}>
                <Image source={{ uri: imageUri }} style={styles.imagePreview} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={removeImage}
                  activeOpacity={0.8}
                >
                  <FontAwesome name="times" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.imagePickerButton}
                onPress={showImageOptions}
                activeOpacity={0.8}
              >
                <View style={styles.imageIconCircle}>
                  <FontAwesome name="camera" size={24} color="#2563EB" />
                </View>
                <Text style={styles.imagePickerText}>Upload a Photo</Text>
                <Text style={styles.imagePickerSubtext}>
                  Take a new photo or select from gallery
                </Text>
              </TouchableOpacity>
            )}
          </Animated.View>

          <Animated.View
            entering={FadeInUp.delay(400).duration(600).springify()}
            style={{ marginTop: 10, marginBottom: 40 }}
          >
            <TouchableOpacity
              style={[
                styles.submitButtonBox,
                creating && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={creating}
              activeOpacity={0.8}
            >
              <View style={styles.submitContent}>
                {creating ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <FontAwesome name="paper-plane" size={16} color="#FFFFFF" />
                    <Text style={styles.submitButtonText}>Submit Ticket</Text>
                  </>
                )}
              </View>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>

        <Modal
          visible={showImageModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowImageModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Add Image</Text>
              <Text style={styles.modalSubtitle}>Choose an option</Text>

              <TouchableOpacity style={styles.modalOption} onPress={takePhoto}>
                <FontAwesome name="camera" size={20} color="#2563EB" />
                <Text style={styles.modalOptionText}>Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalOption} onPress={pickImage}>
                <FontAwesome name="picture-o" size={20} color="#2563EB" />
                <Text style={styles.modalOptionText}>Choose from Library</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalOption, styles.modalCancelActive]}
                onPress={() => setShowImageModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  content: {
    padding: 20,
    gap: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 16,
  },
  pickerContainer: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
  },
  picker: {
    height: 50,
  },
  pickerContainerAndroid: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
  },
  pickerAndroid: {
    height: 50,
    color: "#111827",
  },
  inputContainer: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  textarea: {
    fontSize: 15,
    color: "#111827",
    minHeight: 120,
  },
  inputError: {
    borderColor: "#FCA5A5",
    backgroundColor: "#FEF2F2",
  },
  errorText: {
    color: "#DC2626",
    fontSize: 13,
    marginTop: 8,
    fontWeight: "500",
  },
  helperText: {
    color: "#6B7280",
    fontSize: 13,
    marginTop: 8,
  },
  imagePickerButton: {
    borderWidth: 2,
    borderColor: "#BFDBFE",
    borderStyle: "dashed",
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EFF6FF",
  },
  imageIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  imagePickerText: {
    color: "#2563EB",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  imagePickerSubtext: {
    color: "#6B7280",
    fontSize: 13,
  },
  imagePreviewContainer: {
    position: "relative",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  imagePreview: {
    width: "100%",
    height: 200,
  },
  removeImageButton: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.5)",
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  submitButtonBox: {
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#2563EB",
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  submitContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 12,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 24,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  modalOptionText: {
    fontSize: 16,
    color: "#374151",
    marginLeft: 16,
    fontWeight: "500",
  },
  modalCancelActive: {
    borderBottomWidth: 0,
    justifyContent: "center",
    marginTop: 8,
  },
  modalCancelText: {
    fontSize: 16,
    color: "#EF4444",
    fontWeight: "600",
  },
});
