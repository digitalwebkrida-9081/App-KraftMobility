import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Image,
  TextInput,
  Modal,
  Platform,
  RefreshControl,
} from "react-native";

import { Picker } from "@react-native-picker/picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchTicketDetails,
  updateTicketStatus,
  updateTicket,
  deleteTicket,
  addNoteToTicket,
  extendTicket,
} from "@/store/ticketSlice";
import { Colors } from "@/constants/Colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { FontAwesome, MaterialIcons } from "@expo/vector-icons";
import { Ticket, ticketService } from "@/services/ticket";
import { userService, User } from "@/services/user";
import Slider from "@react-native-community/slider";
import { hasPermission } from "@/utils/rolePermissions";

import { API_URL } from "@/constants/Config";
import ImageViewer from "react-native-image-zoom-viewer";

const SERVICES = ["Plumbing", "Electrical", "Carpentry", "Gas", "Others"];

const StatusBadge = ({ status }: { status: string }) => {
  let backgroundColor = "#e0e0e0";
  let textColor = "#333";

  switch (status) {
    case "Pending":
      backgroundColor = "#fff3cd";
      textColor = "#856404";
      break;
    case "In Progress":
      backgroundColor = "#d1ecf1";
      textColor = "#0c5460";
      break;
    case "Completed":
      backgroundColor = "#d4edda";
      textColor = "#155724";
      break;
    case "Rejected":
      backgroundColor = "#f8d7da";
      textColor = "#721c24";
      break;
  }

  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{status}</Text>
    </View>
  );
};

const PriorityBadge = ({ priority }: { priority: string }) => {
  let color = "#333";
  switch (priority) {
    case "Low":
      color = "#2eb85c";
      break;
    case "Medium":
      color = "#f9b115";
      break;
    case "High":
    case "Urgent":
      color = "#e55353";
      break;
  }
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: color,
          marginRight: 6,
        }}
      />
      <Text style={{ fontSize: 14, fontWeight: "600", color }}>{priority}</Text>
    </View>
  );
};

export default function TicketDetailsScreen() {
  const { id } = useLocalSearchParams();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const {
    selectedTicket: ticket,
    loading,
    error,
    updating,
    deleting,
  } = useAppSelector((state) => state.tickets);
  const { user } = useAppSelector((state) => state.auth);

  // Role-based permissions
  const canEdit = user?.role
    ? hasPermission(user.role, "canEditTicket")
    : false;
  const canDelete = user?.role
    ? hasPermission(user.role, "canDeleteTicket")
    : false;
  const canExtend = user?.role
    ? hasPermission(user.role, "canExtendTicketTime")
    : false;
  const canAddNotes = user?.role
    ? hasPermission(user.role, "canAddNotes")
    : false;
  const canChangeStatus = user?.role
    ? hasPermission(user.role, "canChangeTicketStatus")
    : false;
  const canAssign = user?.role
    ? hasPermission(user.role, "canAssignTicket")
    : false;

  const [noteText, setNoteText] = useState("");
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [extendDays, setExtendDays] = useState(8);
  const [operators, setOperators] = useState<User[]>([]);
  const [selectedOperatorId, setSelectedOperatorId] = useState("");
  const [assignLoading, setAssignLoading] = useState(false);

  const [editData, setEditData] = useState({
    service: "",
    description: "",
  });

  useEffect(() => {
    if (id && typeof id === "string") {
      dispatch(fetchTicketDetails(id));
    }
  }, [dispatch, id]);

  const onRefresh = React.useCallback(() => {
    if (id && typeof id === "string") {
      setRefreshing(true);
      dispatch(fetchTicketDetails(id))
        .unwrap()
        .then(() => setRefreshing(false))
        .catch(() => setRefreshing(false));
    }
  }, [dispatch, id]);

  useEffect(() => {
    if (ticket) {
      setEditData({
        service: ticket.service || "",
        description: ticket.description || "",
      });
    }
  }, [ticket]);

  const handleStatusUpdate = async (newStatus: Ticket["status"]) => {
    try {
      if (ticket && typeof id === "string") {
        await dispatch(updateTicketStatus({ id, status: newStatus })).unwrap();
        Alert.alert("Success", `Ticket marked as ${newStatus}`);
      }
    } catch (err: any) {
      Alert.alert("Error", err || "Failed to update status");
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Ticket",
      "Are you sure you want to delete this ticket? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              if (typeof id === "string") {
                await dispatch(deleteTicket(id)).unwrap();
                Alert.alert("Success", "Ticket deleted successfully", [
                  {
                    text: "OK",
                    onPress: () => router.back(),
                  },
                ]);
              }
            } catch (err: any) {
              Alert.alert("Error", err || "Failed to delete ticket");
            }
          },
        },
      ],
    );
  };

  const handleEditSubmit = async () => {
    try {
      if (typeof id === "string") {
        await dispatch(
          updateTicket({
            id,
            updates: editData,
          }),
        ).unwrap();
        setShowEditModal(false);
        Alert.alert("Success", "Ticket updated successfully");
      }
    } catch (err: any) {
      Alert.alert("Error", err || "Failed to update ticket");
    }
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;

    try {
      if (typeof id === "string") {
        await dispatch(addNoteToTicket({ id, note: noteText })).unwrap();
        setNoteText("");
        Alert.alert("Success", "Note added successfully");
      }
    } catch (err: any) {
      Alert.alert("Error", err || "Failed to add note");
    }
  };

  const handleExtend = async () => {
    try {
      if (typeof id === "string") {
        await dispatch(
          extendTicket({ id, days: Math.round(extendDays) }),
        ).unwrap();
        setShowExtendModal(false);
        Alert.alert(
          "Success",
          `Ticket extended by ${Math.round(extendDays)} days`,
        );
      }
    } catch (err: any) {
      Alert.alert("Error", err || "Failed to extend ticket");
    }
  };

  // Fetch operators when assign modal opens
  useEffect(() => {
    if (showAssignModal && canAssign) {
      const fetchOperators = async () => {
        try {
          const ops = await userService.getOperators();
          setOperators(ops);
          // Pre-select already assigned operator
          if (ticket?.assignedTo) {
            setSelectedOperatorId(ticket.assignedTo);
          }
        } catch (error) {
          console.error("Failed to fetch operators:", error);
          Alert.alert("Error", "Failed to load operators list");
        }
      };
      fetchOperators();
    }
  }, [showAssignModal, canAssign, ticket]);

  const handleAssign = async () => {
    if (!selectedOperatorId) {
      Alert.alert("Error", "Please select an operator");
      return;
    }

    const operator = operators.find((op) => op.id === selectedOperatorId);
    if (!operator) {
      Alert.alert("Error", "Selected operator not found");
      return;
    }

    try {
      setAssignLoading(true);
      if (typeof id === "string") {
        await ticketService.assignTicket(
          id,
          selectedOperatorId,
          operator.username,
        );
        setShowAssignModal(false);
        // Refresh ticket details
        await dispatch(fetchTicketDetails(id));
        Alert.alert("Success", `Ticket assigned to ${operator.username}`);
      }
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to assign ticket");
    } finally {
      setAssignLoading(false);
    }
  };

  const isExpired = (expiryDate?: string) => {
    if (!expiryDate) return false;
    return new Date(expiryDate) < new Date();
  };

  const getExpiryStatus = (expiryDate?: string) => {
    if (!expiryDate) return null;
    const now = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        text: `Overdue by ${Math.abs(diffDays)} days`,
        color: Colors.light.danger,
      };
    } else if (diffDays <= 3) {
      return { text: `Expiring in ${diffDays} days`, color: "#f9b115" };
    }
    return null;
  };

  if (loading && !ticket) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() =>
            id && typeof id === "string" && dispatch(fetchTicketDetails(id))
          }
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Ticket not found</Text>
      </View>
    );
  }

  const expiryStatus = getExpiryStatus(ticket.expiresAt);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <FontAwesome name="arrow-left" size={20} color={Colors.light.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ticket #{ticket.ticketId}</Text>
        <View style={{ flexDirection: "row", gap: 15 }}>
          <TouchableOpacity
            onPress={() => setShowTimelineModal(true)}
            style={{ padding: 5 }}
            activeOpacity={0.7}
          >
            <MaterialIcons
              name="timeline"
              size={24}
              color={Colors.light.primary}
            />
          </TouchableOpacity>
          {canDelete ? (
            <TouchableOpacity
              onPress={handleDelete}
              style={styles.deleteButton}
            >
              {deleting ? (
                <ActivityIndicator size="small" color={Colors.light.danger} />
              ) : (
                <FontAwesome
                  name="trash"
                  size={20}
                  color={Colors.light.danger}
                />
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Status & Priority Card */}
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Status</Text>
              <StatusBadge status={ticket.status} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Priority</Text>
              <PriorityBadge priority={ticket.priority} />
            </View>
          </View>

          {/* Expiry Info */}
          {ticket.expiresAt && (
            <View style={styles.expirySection}>
              <View style={styles.row}>
                <FontAwesome name="calendar" size={14} color="#666" />
                <Text style={styles.expiryLabel}>Expires:</Text>
                <Text style={styles.expiryDate}>
                  {new Date(ticket.expiresAt).toLocaleDateString()}
                </Text>
              </View>
              {expiryStatus && (
                <View
                  style={[
                    styles.expiryBadge,
                    { backgroundColor: `${expiryStatus.color}20` },
                  ]}
                >
                  <MaterialIcons
                    name="warning"
                    size={14}
                    color={expiryStatus.color}
                  />
                  <Text
                    style={[styles.expiryText, { color: expiryStatus.color }]}
                  >
                    {expiryStatus.text}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Service Details Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Service Information</Text>
          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <FontAwesome
              name="wrench"
              size={16}
              color={Colors.light.primary}
              style={styles.icon}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Service Type</Text>
              <Text style={styles.infoValue}>{ticket.service}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <FontAwesome
              name="clock-o"
              size={16}
              color={Colors.light.primary}
              style={styles.icon}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Created</Text>
              <Text style={styles.infoValue}>
                {new Date(ticket.createdAt).toLocaleString()}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <FontAwesome
              name="refresh"
              size={16}
              color={Colors.light.primary}
              style={styles.icon}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Last Updated</Text>
              <Text style={styles.infoValue}>
                {new Date(ticket.updatedAt).toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {/* User Details Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Customer Information</Text>
          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <FontAwesome
              name="user"
              size={16}
              color={Colors.light.primary}
              style={styles.icon}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Name</Text>
              <Text style={styles.infoValue}>
                {ticket.name || ticket.userEmail || "N/A"}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <FontAwesome
              name="phone"
              size={16}
              color={Colors.light.primary}
              style={styles.icon}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Contact</Text>
              <Text style={styles.infoValue}>
                {ticket.userDetails?.phoneNumber || "N/A"}
              </Text>
            </View>
          </View>

          {ticket.userEmail && (
            <View style={styles.infoRow}>
              <FontAwesome
                name="envelope"
                size={16}
                color={Colors.light.primary}
                style={styles.icon}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{ticket.userEmail}</Text>
              </View>
            </View>
          )}

          {ticket.assignedToName && (
            <View style={styles.infoRow}>
              <FontAwesome
                name="user-circle"
                size={16}
                color={Colors.light.success}
                style={styles.icon}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>Assigned To</Text>
                <Text
                  style={[styles.infoValue, { color: Colors.light.success }]}
                >
                  {ticket.assignedToName}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Description Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Description</Text>
          <View style={styles.divider} />
          <Text style={styles.description}>{ticket.description}</Text>
        </View>

        {/* Image Card */}
        {ticket.image && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Attached Image</Text>
            <View style={styles.divider} />
            <View style={styles.divider} />
            <TouchableOpacity onPress={() => setShowImageModal(true)}>
              <Image
                source={{
                  uri: ticket.image.startsWith("http")
                    ? ticket.image
                    : `${API_URL.replace(/\/api\/?$/, "")}/${ticket.image.replace(/^\/?/, "")}`,
                }}
                style={styles.image}
                resizeMode="cover"
              />
              <Text style={styles.imageHint}>Tap to view full size</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Notes Card */}
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>Notes & Updates</Text>
            {canAddNotes && (
              <TouchableOpacity
                style={styles.addNoteButton}
                onPress={() => setShowNotesModal(true)}
              >
                <FontAwesome name="plus" size={14} color="#fff" />
                <Text style={styles.addNoteText}>Add Note</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.divider} />

          {ticket.notes && ticket.notes.length > 0 ? (
            ticket.notes.map((note, index) => (
              <View key={index} style={styles.noteItem}>
                <View style={styles.noteHeader}>
                  <View style={styles.noteAuthor}>
                    <View style={styles.authorAvatar}>
                      <Text style={styles.authorInitial}>
                        {note.author.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.authorName}>{note.author}</Text>
                  </View>
                  <Text style={styles.noteTime}>
                    {new Date(note.timestamp).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.noteContent}>{note.content}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.noNotes}>No notes available yet</Text>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          {canEdit && (
            <TouchableOpacity
              style={[styles.actionButton, styles.editButton]}
              onPress={() => setShowEditModal(true)}
            >
              <FontAwesome name="edit" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>Edit Ticket</Text>
            </TouchableOpacity>
          )}

          {canExtend && (
            <TouchableOpacity
              style={[styles.actionButton, styles.extendButton]}
              onPress={() => setShowExtendModal(true)}
            >
              <FontAwesome name="clock-o" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>Extend Time</Text>
            </TouchableOpacity>
          )}

          {canChangeStatus && ticket.status === "Pending" && (
            <>
              <TouchableOpacity
                style={[styles.actionButton, styles.progressButton]}
                onPress={() => handleStatusUpdate("In Progress")}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <FontAwesome name="play" size={16} color="#fff" />
                    <Text style={styles.actionButtonText}>Start Progress</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.rejectButton]}
                onPress={() => handleStatusUpdate("Rejected")}
                disabled={updating}
              >
                <FontAwesome name="times" size={16} color="#fff" />
                <Text style={styles.actionButtonText}>Reject</Text>
              </TouchableOpacity>
            </>
          )}

          {canChangeStatus && ticket.status === "In Progress" && (
            <TouchableOpacity
              style={[styles.actionButton, styles.completeButton]}
              onPress={() => handleStatusUpdate("Completed")}
              disabled={updating}
            >
              <FontAwesome name="check" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>Mark Completed</Text>
            </TouchableOpacity>
          )}

          {canChangeStatus &&
            (ticket.status === "Completed" || ticket.status === "Rejected") && (
              <TouchableOpacity
                style={[styles.actionButton, styles.reopenButton]}
                onPress={() => handleStatusUpdate("Pending")}
                disabled={updating}
              >
                <FontAwesome name="undo" size={16} color="#fff" />
                <Text style={styles.actionButtonText}>Reopen Ticket</Text>
              </TouchableOpacity>
            )}

          {canAssign && (
            <TouchableOpacity
              style={[styles.actionButton, styles.assignButton]}
              onPress={() => setShowAssignModal(true)}
            >
              <FontAwesome name="user-plus" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>Assign Operator</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Timeline Modal */}
      <Modal
        visible={showTimelineModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTimelineModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Timeline Details</Text>
              <TouchableOpacity onPress={() => setShowTimelineModal(false)}>
                <FontAwesome name="times" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={{ gap: 15, paddingVertical: 10 }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  borderBottomWidth: 1,
                  borderBottomColor: "#eee",
                  paddingBottom: 8,
                }}
              >
                <Text style={{ fontWeight: "600" }}>Ticket Create Time</Text>
                <Text style={{ color: "#666" }}>
                  {new Date(ticket.createdAt).toLocaleString()}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  borderBottomWidth: 1,
                  borderBottomColor: "#eee",
                  paddingBottom: 8,
                }}
              >
                <Text style={{ fontWeight: "600" }}>Last Update</Text>
                <Text style={{ color: "#666" }}>
                  {new Date(ticket.updatedAt).toLocaleString()}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  borderBottomWidth: 1,
                  borderBottomColor: "#eee",
                  paddingBottom: 8,
                }}
              >
                <Text style={{ fontWeight: "600" }}>Expires At</Text>
                <Text style={{ color: Colors.light.primary }}>
                  {ticket.expiresAt
                    ? new Date(ticket.expiresAt).toLocaleDateString()
                    : "N/A"}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  borderBottomWidth: 1,
                  borderBottomColor: "#eee",
                  paddingBottom: 8,
                }}
              >
                <Text style={{ fontWeight: "600" }}>Login Time</Text>
                <Text style={{ color: "#666" }}>
                  {ticket.userDetails?.lastLogin
                    ? new Date(ticket.userDetails.lastLogin).toLocaleString()
                    : "N/A"}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  borderBottomWidth: 1,
                  borderBottomColor: "#eee",
                  paddingBottom: 8,
                }}
              >
                <Text style={{ fontWeight: "600" }}>Ticket Close Time</Text>
                <Text style={{ color: "#666" }}>
                  {ticket.status === "Completed"
                    ? new Date(ticket.updatedAt).toLocaleString()
                    : "In Progress/Pending"}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  paddingBottom: 8,
                }}
              >
                <Text style={{ fontWeight: "600" }}>Ticket Status</Text>
                <Text
                  style={{
                    color:
                      ticket.status === "Completed"
                        ? Colors.light.success
                        : ticket.status === "Pending"
                          ? Colors.light.warning
                          : Colors.light.primary,
                    fontWeight: "bold",
                  }}
                >
                  {ticket.status}
                </Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowTimelineModal(false)}
              >
                <Text style={styles.cancelButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Notes Modal */}
      <Modal
        visible={showNotesModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNotesModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Note</Text>
              <TouchableOpacity onPress={() => setShowNotesModal(false)}>
                <FontAwesome name="times" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.noteInput}
              value={noteText}
              onChangeText={setNoteText}
              placeholder="Enter your note here..."
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowNotesModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleAddNote}
                disabled={!noteText.trim()}
              >
                <Text style={styles.submitButtonText}>Add Note</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Ticket</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <FontAwesome name="times" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Service</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={editData.service}
                onValueChange={(itemValue) =>
                  setEditData({ ...editData, service: itemValue })
                }
                style={styles.picker}
              >
                {SERVICES.map((svc) => (
                  <Picker.Item key={svc} label={svc} value={svc} />
                ))}
              </Picker>
            </View>

            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={styles.noteInput}
              value={editData.description}
              onChangeText={(text) =>
                setEditData({ ...editData, description: text })
              }
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleEditSubmit}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Extend Modal */}
      <Modal
        visible={showExtendModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExtendModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Extend Ticket Time</Text>
              <TouchableOpacity onPress={() => setShowExtendModal(false)}>
                <FontAwesome name="times" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.extendLabel}>
              Select number of days to extend:
            </Text>
            <Text style={styles.extendDaysText}>
              {Math.round(extendDays)} Days
            </Text>

            <Slider
              style={styles.slider}
              minimumValue={1}
              maximumValue={30}
              step={1}
              value={extendDays}
              onValueChange={setExtendDays}
              minimumTrackTintColor={Colors.light.primary}
              maximumTrackTintColor="#e0e0e0"
              thumbTintColor={Colors.light.primary}
            />

            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>1 day</Text>
              <Text style={styles.sliderLabel}>30 days</Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowExtendModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleExtend}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>Extend</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Assign Operator Modal */}
      <Modal
        visible={showAssignModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAssignModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assign Operator</Text>
              <TouchableOpacity onPress={() => setShowAssignModal(false)}>
                <FontAwesome name="times" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Select Operator</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedOperatorId}
                onValueChange={(value) => setSelectedOperatorId(value)}
                style={styles.picker}
              >
                <Picker.Item label="Select an operator..." value="" />
                {operators.map((operator) => (
                  <Picker.Item
                    key={operator.id}
                    label={operator.username}
                    value={operator.id}
                  />
                ))}
              </Picker>
            </View>

            {operators.length === 0 && (
              <Text style={styles.noOperatorsText}>
                No operators available. Please contact an administrator.
              </Text>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowAssignModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleAssign}
                disabled={assignLoading || !selectedOperatorId}
              >
                {assignLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>Assign</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Image Modal with Zoom */}
      <Modal
        visible={showImageModal}
        transparent={true}
        onRequestClose={() => setShowImageModal(false)}
      >
        <ImageViewer
          imageUrls={[
            {
              url: ticket.image
                ? ticket.image.startsWith("http")
                  ? ticket.image
                  : `${API_URL.replace(/\/api\/?$/, "")}/${ticket.image.replace(/^\/?/, "")}`
                : "",
            },
          ]}
          index={0}
          onSwipeDown={() => setShowImageModal(false)}
          enableSwipeDown={true}
          renderHeader={() => (
            <TouchableOpacity
              style={{
                position: "absolute",
                top: 40,
                right: 20,
                zIndex: 1,
                padding: 10,
              }}
              onPress={() => setShowImageModal(false)}
            >
              <FontAwesome name="times" size={30} color="#fff" />
            </TouchableOpacity>
          )}
        />
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  backButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.light.text,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    color: Colors.light.danger,
    fontSize: 16,
    marginBottom: 10,
    textAlign: "center",
  },
  retryButton: {
    padding: 10,
    backgroundColor: Colors.light.primary,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
    fontWeight: "600",
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  expirySection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  expiryLabel: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
  },
  expiryDate: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.text,
    marginLeft: 8,
  },
  expiryBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 8,
    gap: 6,
  },
  expiryText: {
    fontSize: 12,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.text,
  },
  divider: {
    height: 1,
    backgroundColor: "#f0f0f0",
    marginVertical: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  icon: {
    width: 32,
    textAlign: "center",
  },
  infoLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.light.text,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: "#444",
  },
  image: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
  },
  imageHint: {
    fontSize: 12,
    color: "#999",
    textAlign: "center",
    marginTop: 8,
  },
  addNoteButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  addNoteText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  noteItem: {
    backgroundColor: "#f8f9fa",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: Colors.light.primary,
  },
  noteHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  noteAuthor: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  authorAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.light.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  authorInitial: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  authorName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.text,
  },
  noteTime: {
    fontSize: 11,
    color: "#999",
  },
  noteContent: {
    fontSize: 13,
    color: "#444",
    lineHeight: 20,
  },
  noNotes: {
    textAlign: "center",
    color: "#999",
    fontSize: 14,
    paddingVertical: 20,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 50,
    borderRadius: 12,
    gap: 8,
  },
  editButton: {
    backgroundColor: Colors.light.info,
  },
  extendButton: {
    backgroundColor: "#f9b115",
  },
  progressButton: {
    backgroundColor: Colors.light.info,
  },
  rejectButton: {
    backgroundColor: Colors.light.danger,
  },
  completeButton: {
    backgroundColor: Colors.light.success,
  },
  reopenButton: {
    backgroundColor: "#6c757d",
  },
  assignButton: {
    backgroundColor: "#6f42c1", // Purple color for assign action
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.light.text,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: Colors.light.text,
    minHeight: 100,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#e0e0e0",
  },
  submitButton: {
    backgroundColor: Colors.light.primary,
  },
  cancelButtonText: {
    color: "#333",
    fontSize: 16,
    fontWeight: "600",
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: Colors.light.text,
    marginBottom: 16,
  },
  extendLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  extendDaysText: {
    fontSize: 32,
    fontWeight: "bold",
    color: Colors.light.primary,
    textAlign: "center",
    marginBottom: 20,
  },
  slider: {
    width: "100%",
    height: 40,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  sliderLabel: {
    fontSize: 12,
    color: "#999",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    marginBottom: 16,
    backgroundColor: "#f9f9f9",
  },
  picker: {
    height: 50,
  },
  noOperatorsText: {
    textAlign: "center",
    color: "#999",
    fontSize: 14,
    marginBottom: 16,
    fontStyle: "italic",
  },
  imageModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  imageModalClose: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  imageModalImage: {
    width: "100%",
    height: "100%",
  },
});
