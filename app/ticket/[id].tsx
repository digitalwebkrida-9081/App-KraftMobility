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
import Toast from "react-native-toast-message";

import { useLocalSearchParams, useRouter } from "expo-router";
import CustomDropdown from "@/components/CustomDropdown";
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
import { ratingService } from "@/services/rating";

import { API_URL } from "@/constants/Config";
import ImageViewer from "react-native-image-zoom-viewer";

const SERVICES = ["Plumbing", "Electrical", "Carpentry", "Gas", "Others"];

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
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Rating state
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingFeedback, setRatingFeedback] = useState("");
  const [ticketRating, setTicketRating] = useState<any>(null);
  const [ratingLoading, setRatingLoading] = useState(false);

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
      if (ticket.status === "Completed") {
        ratingService
          .getRatingByTicketId(ticket.id)
          .then((res: any) => setTicketRating(res.data || res))
          .catch(() => setTicketRating(null));
      }
    }
  }, [ticket]);

  const handleStatusUpdate = async (newStatus: Ticket["status"]) => {
    try {
      if (ticket && typeof id === "string") {
        await dispatch(updateTicketStatus({ id, status: newStatus })).unwrap();
        Toast.show({
          type: "success",
          text1: "Success",
          text2: `Ticket marked as ${newStatus}`,
        });
      }
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: err || "Failed to update status",
      });
    }
  };

  const handleDelete = () => {
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      if (typeof id === "string") {
        await dispatch(deleteTicket(id)).unwrap();
        setShowDeleteModal(false);
        Toast.show({
          type: "success",
          text1: "Success",
          text2: "Ticket deleted successfully",
        });
        setTimeout(() => {
          router.back();
        }, 1500);
      }
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: err || "Failed to delete ticket",
      });
    }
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
        Toast.show({
          type: "success",
          text1: "Success",
          text2: "Ticket updated successfully",
        });
      }
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: err || "Failed to update ticket",
      });
    }
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;

    try {
      if (typeof id === "string") {
        await dispatch(addNoteToTicket({ id, note: noteText })).unwrap();
        setNoteText("");
        Toast.show({
          type: "success",
          text1: "Success",
          text2: "Note added successfully",
        });
      }
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: err || "Failed to add note",
      });
    }
  };

  const handleSubmitRating = async () => {
    try {
      if (typeof id === "string") {
        setRatingLoading(true);
        await ratingService.createRating(
          id,
          Math.round(ratingValue),
          ratingFeedback,
        );
        const newRating = await ratingService.getRatingByTicketId(id);
        setTicketRating(newRating.data || newRating);
        setShowRatingModal(false);
        Toast.show({
          type: "success",
          text1: "Success",
          text2: "Thank you for your rating!",
        });
      }
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: err?.message || "Failed to submit rating",
      });
    } finally {
      setRatingLoading(false);
    }
  };

  const handleExtend = async () => {
    try {
      if (typeof id === "string") {
        await dispatch(
          extendTicket({ id, days: Math.round(extendDays) }),
        ).unwrap();
        setShowExtendModal(false);
        Toast.show({
          type: "success",
          text1: "Success",
          text2: `Ticket extended by ${Math.round(extendDays)} days`,
        });
      }
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: err || "Failed to extend ticket",
      });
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
          Toast.show({
            type: "error",
            text1: "Error",
            text2: "Failed to load operators list",
          });
        }
      };
      fetchOperators();
    }
  }, [showAssignModal, canAssign, ticket]);

  const handleAssign = async () => {
    if (!selectedOperatorId) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Please select an operator",
      });
      return;
    }

    const operator = operators.find((op) => op.id === selectedOperatorId);
    if (!operator) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Selected operator not found",
      });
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
        Toast.show({
          type: "success",
          text1: "Success",
          text2: `Ticket assigned to ${operator.username}`,
        });
      }
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: err?.message || "Failed to assign ticket",
      });
    } finally {
      setAssignLoading(false);
    }
  };

  const isExpired = (expiryDate?: string) => {
    if (!expiryDate) return false;
    return new Date(expiryDate) < new Date();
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "#F59E0B";
      case "In Progress":
        return "#3B82F6";
      case "Completed":
        return "#10B981";
      case "Rejected":
        return "#EF4444";
      default:
        return "#E5E7EB";
    }
  };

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
        {/* Service Details Card */}
        <View
          style={[
            styles.card,
            {
              borderWidth: 1.5,
              borderColor: getStatusColor(ticket.status),
              boxShadow: `0px 3px 10px ${getStatusColor(ticket.status)}26`,
            },
          ]}
        >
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

          <View style={styles.infoRow}>
            <FontAwesome
              name="map-marker"
              size={16}
              color={Colors.light.primary}
              style={styles.icon}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Location (City / Area)</Text>
              <Text style={styles.infoValue}>
                {ticket.userDetails?.location || "N/A"}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <FontAwesome
              name="home"
              size={16}
              color={Colors.light.primary}
              style={styles.icon}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Property Address</Text>
              <Text style={styles.infoValue}>
                {ticket.userDetails?.propertyAddress || "N/A"}
              </Text>
            </View>
          </View>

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

        {ticket.status === "Completed" &&
          (user?.role === "Admin" ||
            user?.role === "HR" ||
            ((user?.role === "User" || user?.role === "End-User") &&
              String(ticket.userId) === String(user.id))) && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Feedback & Rating</Text>
              <View style={styles.divider} />
              {ticketRating ? (
                <View style={styles.infoRow}>
                  <FontAwesome
                    name="star"
                    size={16}
                    color="#f9b115"
                    style={styles.icon}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>
                      Rating ({ticketRating.rating}/5)
                    </Text>
                    <Text style={styles.infoValue}>
                      {ticketRating.feedback || "No feedback provided."}
                    </Text>
                  </View>
                </View>
              ) : (user?.role === "User" || user?.role === "End-User") &&
                String(ticket.userId) === String(user.id) ? (
                <TouchableOpacity
                  style={[styles.actionButton, styles.ratingButton]}
                  onPress={() => setShowRatingModal(true)}
                >
                  <FontAwesome name="star" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Rate this Ticket</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.noNotes}>
                  User has not rated this ticket yet.
                </Text>
              )}
            </View>
          )}

        {/* Action Buttons */}
        <View style={styles.actions}>
          {(canEdit || canExtend) && (
            <View style={styles.actionRow}>
              {canEdit && (
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.editButton,
                    { flex: 1 },
                    ticket.status === "Completed" && { opacity: 0.5 },
                  ]}
                  onPress={() => {
                    if (ticket.status === "In Progress") {
                      Toast.show({
                        type: "info",
                        text1: "Notice",
                        text2:
                          "You cannot edit a ticket while it is in progress.",
                      });
                    } else {
                      setShowEditModal(true);
                    }
                  }}
                  disabled={ticket.status === "Completed"}
                >
                  <FontAwesome name="edit" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Edit</Text>
                </TouchableOpacity>
              )}

              {canExtend && (
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.extendButton,
                    { flex: 1 },
                    ticket.status === "Completed" && { opacity: 0.5 },
                  ]}
                  onPress={() => setShowExtendModal(true)}
                  disabled={ticket.status === "Completed"}
                >
                  <FontAwesome name="clock-o" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Extend</Text>
                </TouchableOpacity>
              )}
            </View>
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

            <View style={{ marginBottom: 16, zIndex: 100, elevation: 10 }}>
              <CustomDropdown
                label="Service"
                data={SERVICES.map((svc) => ({ label: svc, value: svc }))}
                value={editData.service}
                onSelect={(val) => setEditData({ ...editData, service: val })}
                placeholder="Select Service"
              />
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

            <View
              style={{
                marginBottom: 16,
                marginTop: 4,
                zIndex: 100,
                elevation: 10,
              }}
            >
              <CustomDropdown
                label="Select Operator"
                data={operators.map((op) => ({
                  label: op.username,
                  value: op.id,
                }))}
                value={selectedOperatorId}
                onSelect={(val) => setSelectedOperatorId(val)}
                placeholder="Select an Operator..."
              />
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

      {/* Rating Modal */}
      <Modal
        visible={showRatingModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRatingModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Rate Service</Text>
              <TouchableOpacity onPress={() => setShowRatingModal(false)}>
                <FontAwesome name="times" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={styles.starRatingContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setRatingValue(star)}
                  style={styles.starButton}
                >
                  <FontAwesome
                    name={star <= ratingValue ? "star" : "star-o"}
                    size={40}
                    color={
                      star <= ratingValue
                        ? [
                            "#EF4444",
                            "#F97316",
                            "#EAB308",
                            "#84CC16",
                            "#22C55E",
                          ][ratingValue - 1]
                        : "#e0e0e0"
                    }
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Feedback (Optional)</Text>
            <TextInput
              style={styles.noteInput}
              value={ratingFeedback}
              onChangeText={setRatingFeedback}
              placeholder="How was the service?"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowRatingModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleSubmitRating}
                disabled={ratingLoading}
              >
                {ratingLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>Submit Rating</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: "auto" }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Delete Ticket</Text>
              <TouchableOpacity onPress={() => setShowDeleteModal(false)}>
                <FontAwesome name="times" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={{ fontSize: 16, color: "#4B5563", marginBottom: 24 }}>
              Are you sure you want to delete this ticket? This action cannot be
              undone.
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: "#EF4444" }]}
                onPress={confirmDelete}
              >
                {deleting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    paddingTop: 20,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    padding: 8,
    backgroundColor: "#F3F4F6",
    borderRadius: 8,
  },
  deleteButton: {
    padding: 8,
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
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
    backgroundColor: "#F9FAFB",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#F9FAFB",
  },
  errorText: {
    color: "#EF4444",
    fontSize: 16,
    marginBottom: 10,
    textAlign: "center",
  },
  retryButton: {
    padding: 10,
    backgroundColor: "#2563EB",
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    boxShadow: "0px 3px 10px rgba(0, 0, 0, 0.15)",
    elevation: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 8,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "600",
  },
  expirySection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  expiryLabel: {
    fontSize: 14,
    color: "#6B7280",
    marginLeft: 8,
  },
  expiryDate: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    marginLeft: 8,
  },
  expiryBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 12,
    gap: 6,
  },
  expiryText: {
    fontSize: 13,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 16,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  icon: {
    width: 36,
    height: 36,
    textAlign: "center",
    textAlignVertical: "center",
    backgroundColor: "#EFF6FF",
    borderRadius: 18,
    marginRight: 12,
    color: "#2563EB",
    overflow: "hidden",
  },
  infoLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    color: "#4B5563",
  },
  image: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  imageHint: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 8,
    fontStyle: "italic",
  },
  addNoteButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2563EB",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  addNoteText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  noteItem: {
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderLeftWidth: 4,
    borderLeftColor: "#2563EB",
  },
  noteHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  noteAuthor: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  authorAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  authorInitial: {
    color: "#2563EB",
    fontSize: 14,
    fontWeight: "bold",
  },
  authorName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  noteTime: {
    fontSize: 12,
    color: "#6B7280",
  },
  noteContent: {
    fontSize: 14,
    color: "#4B5563",
    lineHeight: 22,
  },
  noNotes: {
    textAlign: "center",
    color: "#6B7280",
    fontSize: 15,
    paddingVertical: 24,
    fontStyle: "italic",
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 54,
    borderRadius: 12,
    gap: 10,
  },
  editButton: {
    backgroundColor: "#10B981",
  },
  extendButton: {
    backgroundColor: "#6366F1",
  },
  progressButton: {
    backgroundColor: "#3B82F6",
  },
  rejectButton: {
    backgroundColor: "#EF4444",
  },
  completeButton: {
    backgroundColor: "#10B981",
  },
  reopenButton: {
    backgroundColor: "#6B7280",
  },
  assignButton: {
    backgroundColor: "#8B5CF6", // Purple color for assign action
  },
  ratingButton: {
    backgroundColor: "#F59E0B", // Warning color for star rating
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: "85%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  noteInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: "#111827",
    minHeight: 120,
    marginBottom: 24,
    backgroundColor: "#F9FAFB",
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#F3F4F6",
  },
  submitButton: {
    backgroundColor: "#2563EB",
  },
  cancelButtonText: {
    color: "#4B5563",
    fontSize: 16,
    fontWeight: "600",
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  starRatingContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    marginVertical: 24,
  },
  starButton: {
    padding: 4,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B5563",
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
