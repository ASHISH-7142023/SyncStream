import React, { useState, useEffect, useCallback } from 'react';
import Modal from '../ui/Modal';
import api from '../../services/api';
import { fileService } from '../../services/fileService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import RoomIcon from '../ui/RoomIcon';

interface Webhook {
  id: string;
  roomId: string;
  token: string;
  name: string;
  createdAt: string;
}

interface CustomRole {
  id: string;
  name: string;
  color: string;
  permissions: string[];
}

interface RoomDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: any;
  memberCount: number;
  onRoomUpdated?: (updatedRoom: any) => void;
}

/**
 * Settings panel for a specific room (roles, invites, danger zone).
 */
const RoomDetailsModal: React.FC<RoomDetailsModalProps> = ({ isOpen, onClose, room, memberCount, onRoomUpdated }) => {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<'overview' | 'roles' | 'webhooks' | 'members'>('overview');
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [loadingWebhooks, setLoadingWebhooks] = useState(false);
  const [newWebhookName, setNewWebhookName] = useState('');
  const [members, setMembers] = useState<any[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const { user } = useAuth();

  const canManageWebhooks = React.useMemo(() => {
    if (!room || !user?.id) return false;
    if (room.ownerId === user.id || room.admins?.includes(user.id)) return true;
    const assignedRoleId = room.memberRoles?.[user.id] || room.userRoles?.[user.id];
    const role = assignedRoleId ? room.customRoles?.find((r: CustomRole) => r.id === assignedRoleId) : null;
    return Boolean(role?.permissions?.includes('MANAGE_WEBHOOKS'));
  }, [room, user?.id]);

  const refreshRoomState = useCallback(async () => {
    if (!room?.id) return;
    try {
      const res = await api.get(`/api/rooms/${room.id}`);
      onRoomUpdated?.(res.data);
    } catch (err) {
      console.error('Failed to refresh room details', err);
    }
  }, [room?.id, onRoomUpdated]);
  
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleColor, setNewRoleColor] = useState('#a78bfa');
  const [newRolePerms, setNewRolePerms] = useState<string[]>([]);
  const availablePerms = ['PIN_MESSAGES', 'MUTE_USERS', 'READ_ONLY', 'MANAGE_WEBHOOKS'];

  const fetchMembers = useCallback(async () => {
    setLoadingMembers(true);
    try {
      const res = await api.get(`/api/rooms/${room.id}/members/details`);
      setMembers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMembers(false);
    }
  }, [room.id]);

  const fetchWebhooks = useCallback(async () => {
    if (!canManageWebhooks) {
      setWebhooks([]);
      return;
    }
    setLoadingWebhooks(true);
    try {
      const res = await api.get(`/api/rooms/${room.id}/webhooks`);
      setWebhooks(res.data);
    } catch (err: any) {
      console.error(err);
      addToast(err?.response?.data?.message || 'Unable to load room webhooks', 'error');
    } finally {
      setLoadingWebhooks(false);
    }
  }, [room.id, canManageWebhooks, addToast]);

  useEffect(() => {
    if (isOpen && activeTab === 'webhooks') {
      if (canManageWebhooks) {
        fetchWebhooks();
      } else {
        setActiveTab('overview');
      }
    } else if (isOpen && activeTab === 'members') {
      fetchMembers();
    }
  }, [isOpen, activeTab, canManageWebhooks, fetchWebhooks, fetchMembers]);

  const assignRole = async (userId: string, roleId: string) => {
    try {
      await api.put(`/api/rooms/${room.id}/members/${userId}/role`, { roleId });
      await refreshRoomState();
      addToast('Member role updated', 'success');
    } catch (err) {
      console.error(err);
      addToast('Failed to assign role: ' + ((err as any).response?.data?.message || 'Unknown error'), 'error');
    }
  };

  const kickUser = async (userId: string) => {
    if (!window.confirm("Are you sure you want to kick this user?")) return;
    try {
      await api.post(`/api/rooms/${room.id}/kick/${userId}`);
      await fetchMembers();
      await refreshRoomState();
      addToast('Member removed from room', 'info');
    } catch (err) {
      console.error(err);
      addToast('Failed to kick user: ' + ((err as any).response?.data?.message || 'Unknown error'), 'error');
    }
  };

  const banUser = async (userId: string) => {
    if (!window.confirm("Are you sure you want to ban this user?")) return;
    try {
      await api.post(`/api/rooms/${room.id}/ban/${userId}`);
      await fetchMembers();
      await refreshRoomState();
      addToast('Member banned from room', 'info');
    } catch (err) {
      console.error(err);
      addToast('Failed to ban user: ' + ((err as any).response?.data?.message || 'Unknown error'), 'error');
    }
  };

  const toggleMuteUser = async (userId: string, currentlyMuted: boolean) => {
    try {
      const action = currentlyMuted ? 'unmute' : 'mute';
      await api.post(`/api/rooms/${room.id}/${action}/${userId}`);
      await refreshRoomState();
      addToast(currentlyMuted ? 'Member unmuted' : 'Member muted', 'info');
    } catch (err) {
      console.error(err);
      addToast('Failed to update mute status: ' + ((err as any).response?.data?.message || 'Unknown error'), 'error');
    }
  };

  const createWebhook = async () => {
    if (!newWebhookName.trim()) return;
    try {
      await api.post(`/api/rooms/${room.id}/webhooks`, { name: newWebhookName });
      setNewWebhookName('');
      await fetchWebhooks();
      addToast('Webhook created', 'success');
    } catch (err: any) {
      console.error(err);
      addToast(err?.response?.data?.message || 'Failed to create webhook', 'error');
    }
  };

  const deleteWebhook = async (id: string) => {
    try {
      await api.delete(`/api/rooms/${room.id}/webhooks/${id}`);
      await fetchWebhooks();
      addToast('Webhook deleted', 'info');
    } catch (err: any) {
      console.error(err);
      addToast(err?.response?.data?.message || 'Failed to delete webhook', 'error');
    }
  };

  const createRole = async () => {
    if (!newRoleName.trim()) return;
    try {
      await api.post(`/api/rooms/${room.id}/custom-roles`, {
        name: newRoleName,
        color: newRoleColor,
        permissions: newRolePerms
      });
      setNewRoleName('');
      setNewRolePerms([]);
      await refreshRoomState();
      addToast('Custom role created!', 'success');
    } catch (err: any) {
      console.error(err);
      addToast(err?.response?.data?.message || 'Failed to create role', 'error');
    }
  };

  const toggleNewRolePerm = (perm: string) => {
    setNewRolePerms(prev => prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]);
  };

  if (!room) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Room Settings">
      <div className="flex border-b border-white/10 mb-4">
        <button 
          className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'overview' ? 'text-brand-400 border-b-2 border-brand-400' : 'text-text-muted hover:text-white'}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        {!room.isDirectMessage && (
          <>
            <button 
              className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'roles' ? 'text-brand-400 border-b-2 border-brand-400' : 'text-text-muted hover:text-white'}`}
              onClick={() => setActiveTab('roles')}
            >
              Roles
            </button>
            <button 
              className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'members' ? 'text-brand-400 border-b-2 border-brand-400' : 'text-text-muted hover:text-white'}`}
              onClick={() => setActiveTab('members')}
            >
              Members
            </button>
            {canManageWebhooks && (
              <button 
                className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'webhooks' ? 'text-brand-400 border-b-2 border-brand-400' : 'text-text-muted hover:text-white'}`}
                onClick={() => setActiveTab('webhooks')}
              >
                Integrations
              </button>
            )}
          </>
        )}
      </div>

      <div className="flex flex-col gap-6 p-2 max-h-[60vh] overflow-y-auto custom-scrollbar">
        {activeTab === 'overview' && (
          <>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-brand-500/20 text-brand-400 flex items-center justify-center text-3xl font-bold shadow-lg border border-brand-500/30">
                {room.isDirectMessage ? '@' : (
                  <RoomIcon
                    roomName={room.name}
                    isPrivate={room.isPrivate}
                    isVoiceChannel={Boolean(room.isVoiceChannel)}
                    size="xl"
                    fallbackHashClassName="text-3xl font-bold"
                  />
                )}
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-1">
                  {room.isDirectMessage ? 'Direct Message' : room.name}
                </h3>
                <div className="flex items-center gap-2 text-sm text-text-muted">
                  <span className="flex items-center gap-1.5"><i className="fa-solid fa-users text-xs"></i> {memberCount} Members</span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5"><i className={room.isPrivate ? "fa-solid fa-lock text-xs" : "fa-solid fa-globe text-xs"}></i> {room.isPrivate ? 'Private' : 'Public'}</span>
                </div>
              </div>
            </div>

            {!room.isDirectMessage && (
              <div className="bg-[#1f2233]/50 border border-white/5 rounded-xl p-4">
                <h4 className="text-sm font-semibold text-white mb-2">Description</h4>
                <p className="text-sm text-gray-300 leading-relaxed">
                  {room.description || 'No description provided.'}
                </p>
              </div>
            )}
          </>
        )}

        {activeTab === 'roles' && (
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Existing Roles</h4>
              {room.customRoles && room.customRoles.length > 0 ? (
                <div className="space-y-2">
                  {room.customRoles.map((role: CustomRole) => (
                    <div key={role.id} className="flex items-center justify-between bg-[#1f2233]/50 border border-white/5 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: role.color }}></div>
                        <span className="text-white font-medium">{role.name}</span>
                      </div>
                      <span className="text-xs text-text-muted">{role.permissions.length} perms</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-muted">No custom roles created yet.</p>
              )}
            </div>

            <div className="border-t border-white/10 pt-4">
              <h4 className="text-sm font-semibold text-white mb-3">Create New Role</h4>
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Role Name (e.g., Designer)"
                  className="w-full bg-[#1f2233] border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-brand-500"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                />
                <div className="flex items-center gap-2">
                  <span className="text-sm text-text-muted">Color:</span>
                  <input type="color" value={newRoleColor} onChange={(e) => setNewRoleColor(e.target.value)} className="bg-transparent border-none w-8 h-8 cursor-pointer" />
                </div>
                <div className="space-y-2 mt-2">
                  <span className="text-sm text-white">Permissions:</span>
                  <div className="grid grid-cols-2 gap-2">
                    {availablePerms.map(perm => (
                      <label key={perm} className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                        <input type="checkbox" checked={newRolePerms.includes(perm)} onChange={() => toggleNewRolePerm(perm)} className="accent-brand-500" />
                        {perm.replace('_', ' ')}
                      </label>
                    ))}
                  </div>
                </div>
                <button onClick={createRole} className="w-full py-2 bg-brand-500 text-white rounded-lg font-medium hover:bg-brand-600 transition-colors mt-2">
                  Create Role
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'members' && (
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-white mb-3">Manage Members</h4>
            {loadingMembers ? (
              <div className="text-center text-text-muted text-sm py-4">Loading members...</div>
            ) : members.length > 0 ? (
              <div className="space-y-2">
                {members.map((m: any) => {
                  const isOwner = room.ownerId === m.id;
                  const isMuted = Boolean(room.mutedUsers?.includes(m.id));
                  return (
                    <div key={m.id} className="flex items-center justify-between bg-[#1f2233]/50 border border-white/5 p-3 rounded-lg">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            m.avatar && (m.avatar.startsWith('http') || m.avatar.startsWith('/'))
                              ? fileService.resolveAvatarUrl(m.avatar)
                              : `https://ui-avatars.com/api/?name=${encodeURIComponent(m.username)}`
                          }
                          alt={m.username}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <div className="flex flex-col">
                          <span className="text-white text-sm font-medium flex items-center gap-2">
                            {m.username}
                            {isOwner && <i className="fa-solid fa-crown text-yellow-500 text-[10px]" title="Owner"></i>}
                            {isMuted && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">Muted</span>}
                          </span>
                        </div>
                      </div>
                      
                      {user && m.id !== user.id && !isOwner && (
                        <div className="flex items-center gap-2">
                          <select 
                            className="bg-[#1a1d2d] border border-white/10 text-xs text-white rounded p-1 outline-none"
                            onChange={(e) => assignRole(m.id, e.target.value)}
                            defaultValue={room.userRoles?.[m.id] || ''}
                          >
                            <option value="">No Role</option>
                            {room.customRoles?.map((r: any) => (
                              <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => toggleMuteUser(m.id, isMuted)}
                            className={`p-1.5 rounded hover:bg-white/10 transition-colors ${isMuted ? 'text-amber-400 bg-amber-500/15' : 'text-text-muted hover:text-amber-400 bg-white/5'}`}
                            title={isMuted ? 'Unmute User' : 'Mute User'}
                          >
                            <i className={`fa-solid ${isMuted ? 'fa-volume-high' : 'fa-volume-xmark'}`}></i>
                          </button>
                          <button onClick={() => kickUser(m.id)} className="p-1.5 text-text-muted hover:text-red-400 bg-white/5 rounded hover:bg-white/10 transition-colors" title="Kick">
                            <i className="fa-solid fa-user-minus"></i>
                          </button>
                          <button onClick={() => banUser(m.id)} className="p-1.5 text-text-muted hover:text-red-500 bg-white/5 rounded hover:bg-white/10 transition-colors" title="Ban">
                            <i className="fa-solid fa-ban"></i>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-text-muted">No members found.</p>
            )}
          </div>
        )}

        {activeTab === 'webhooks' && (
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Active Webhooks</h4>
              {loadingWebhooks ? (
                <div className="text-center text-text-muted text-sm py-4">Loading...</div>
              ) : webhooks.length > 0 ? (
                <div className="space-y-3">
                  {webhooks.map((wh) => (
                    <div key={wh.id} className="bg-[#1f2233]/50 border border-white/5 p-4 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-white font-medium">{wh.name}</span>
                        <button onClick={() => deleteWebhook(wh.id)} className="text-red-400 hover:text-red-300 text-xs">
                          <i className="fa-solid fa-trash"></i> Delete
                        </button>
                      </div>
                      <div className="flex items-center gap-2 bg-[#1a1d2d] p-2 rounded border border-white/10">
                        <code className="text-xs text-brand-400 truncate flex-1 select-all">
                          {window.location.origin}/api/webhooks/{wh.token}
                        </code>
                        <button onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/${wh.token}`);
                          addToast('Webhook URL copied to clipboard!', 'success');
                        }} className="text-text-muted hover:text-white transition-colors" title="Copy Webhook URL">
                          <i className="fa-regular fa-copy"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-muted">No webhooks configured for this room.</p>
              )}
            </div>

            <div className="border-t border-white/10 pt-4">
              <h4 className="text-sm font-semibold text-white mb-3">Add Webhook</h4>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Webhook Name (e.g., GitHub Issues)"
                  className="flex-1 bg-[#1f2233] border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-brand-500"
                  value={newWebhookName}
                  onChange={(e) => setNewWebhookName(e.target.value)}
                />
                <button onClick={createWebhook} className="px-4 bg-brand-500 text-white rounded-lg font-medium hover:bg-brand-600 transition-colors">
                  Create
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default RoomDetailsModal;

