"use client";

import { useEffect, useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, type BaseError } from "wagmi";
import { useMiniApp } from "@neynar/react";
import { Button } from "../button";
import { Input } from "../input";
import { Label } from "../label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../dialog";
import { parseEther } from "viem";
import FocusStakingABI from '../../../../FocusStaking.abi.json';
import { sendMiniAppNotification } from "../../../lib/notifs";
import { 
  useNextGroupId, 
  TokenType
} from "../../../hooks/useFocusStaking";
import { UserSessionTracker } from './UserSessionTracker';

/**
 * SessionMatchingComponent displays user's active sessions and allows starting sessions.
 *
 * This component shows:
 * - User's joined groups that haven't started yet
 * - Active sessions the user is participating in
 * - Ability to start sessions (if user is creator or authorized)
 *
 * @example
 * ```tsx
 * <SessionMatchingComponent />
 * ```
 */
export function SessionMatchingComponent() {
  const { address } = useAccount();
  const { context } = useMiniApp();
  const [matchedUsers, setMatchedUsers] = useState<Array<{ fid: number; username: string }>>([]);
  
  const { isLoading: groupIdLoading } = useNextGroupId();
  
  // Direct contract interaction for creating groups
  const { data: createHash, writeContract: createGroup, isPending: isCreating, error: createError } = useWriteContract();
  const { isLoading: isCreateConfirming, isSuccess: createConfirmed } = useWaitForTransactionReceipt({ hash: createHash });
  
  // Direct contract interaction for joining groups
  const { data: joinHash, writeContract: joinGroup, isPending: isJoining, error: joinError } = useWriteContract();
  const { isLoading: isJoinConfirming, isSuccess: joinConfirmed } = useWaitForTransactionReceipt({ hash: joinHash });
  
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [stakeAmount, setStakeAmount] = useState("");
  const [maxParticipants, setMaxParticipants] = useState("");
  const [sessionDuration, setSessionDuration] = useState("");
  const [maxInactivity, setMaxInactivity] = useState("");
  const [joinGroupId, setJoinGroupId] = useState("");
  const [joinStakeAmount, setJoinStakeAmount] = useState("");
  
  // Contract configuration
  const CONTRACT_ADDRESS = "0xbF5fE6f5547Bbf7b88D8f4371c80A7784CeE12fa" as `0x${string}`;
  const CELO_TOKEN_ADDRESS = "0x99b021A27A9C3029C1df56D5967972cB191c95B" as `0x${string}`;



  // Fetch best friends for matching
  useEffect(() => {
    if (context?.user?.fid) {
      fetch(`/api/best-friends?fid=${context.user.fid}`)
        .then((response) => response.json())
        .then((data) => {
          if (data.bestFriends) {
            setMatchedUsers(data.bestFriends.map((bf: any) => bf.user));
          }
        })
        .catch((error) => console.error("Failed to fetch best friends:", error));
    }
  }, [context?.user?.fid]);

  // Handle creating a session
  const handleCreateSession = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!address || !stakeAmount || !maxParticipants || !sessionDuration || !maxInactivity) return;
    
    const stakeAmountWei = parseEther(stakeAmount);
    const maxSize = BigInt(maxParticipants);
    const duration = BigInt(sessionDuration) * 60n; // Convert minutes to seconds
    const inactivity = BigInt(maxInactivity);
    
    createGroup({
      address: CONTRACT_ADDRESS,
      abi: FocusStakingABI,
      functionName: 'createGroup',
      args: [TokenType.ERC20, CELO_TOKEN_ADDRESS, stakeAmountWei, maxSize, duration, inactivity],
    });
  };

  // Handle joining a group with CELO deposit
  const handleJoinGroup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!address || !joinGroupId || !joinStakeAmount) return;
    
    const stakeAmountWei = parseEther(joinStakeAmount);
    const groupId = BigInt(joinGroupId);
    
    joinGroup({
      address: CONTRACT_ADDRESS,
      abi: FocusStakingABI,
      functionName: 'joinGroup',
      args: [groupId],
      value: stakeAmountWei,
    });
  };



  // Send notification and close dialog on successful create
  useEffect(() => {
    if (createConfirmed) {
      // Send notification
      if (context?.user?.fid && stakeAmount) {
        sendMiniAppNotification({
          fid: context.user.fid,
          title: "Session Created",
          body: `New focus session created with ${stakeAmount} CELO stake!`,
        }).catch(console.error);
      }
      
      // Close dialog after a short delay to show confirmation
      setTimeout(() => {
        setCreateDialogOpen(false);
        setStakeAmount("");
        setMaxParticipants("");
        setSessionDuration("");
        setMaxInactivity("");
      }, 2000);
    }
  }, [createConfirmed, context?.user?.fid, stakeAmount]);

  // Send notification and close dialog on successful join
  useEffect(() => {
    if (joinConfirmed) {
      // Send notification
      if (context?.user?.fid && joinGroupId) {
        sendMiniAppNotification({
          fid: context.user.fid,
          title: "Joined Session",
          body: `Joined focus session #${joinGroupId} with ${joinStakeAmount} CELO stake!`,
        }).catch(console.error);
      }
      
      // Close dialog after a short delay to show confirmation
      setTimeout(() => {
        setJoinDialogOpen(false);
        setJoinGroupId("");
        setJoinStakeAmount("");
      }, 2000);
    }
  }, [joinConfirmed, context?.user?.fid, joinGroupId, joinStakeAmount]);

  if (groupIdLoading) {
    return (
      <div className="rpg-window space-y-4">
        <h3 className="rpg-title text-lg font-semibold mb-4">Your Sessions</h3>
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-muted rounded"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="rpg-window space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="rpg-title text-lg font-semibold">Your Sessions</h3>
        
        <div className="flex gap-2">
          {/* Join Group Dialog */}
          <Dialog open={joinDialogOpen} onOpenChange={setJoinDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">JOIN GROUP</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Join Focus Group</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Group ID</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={joinGroupId}
                    onChange={(e) => setJoinGroupId(e.target.value)}
                  />
                </div>
                
                <div>
                  <Label>Stake Amount (CELO)</Label>
                  <Input
                    type="number"
                    step="0.001"
                    placeholder="0.001"
                    value={joinStakeAmount}
                    onChange={(e) => setJoinStakeAmount(e.target.value)}
                  />
                </div>
                
                <form onSubmit={handleJoinGroup}>
                  <div className="flex gap-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setJoinDialogOpen(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isJoining || isJoinConfirming || !joinGroupId || !joinStakeAmount}
                      className="flex-1"
                    >
                      {isJoining ? "Confirming..." : isJoinConfirming ? "Processing..." : "Join & Deposit CELO"}
                    </Button>
                  </div>
                  {joinHash && <div className="text-xs mt-2">Transaction: {joinHash}</div>}
                  {isJoinConfirming && <div className="text-xs mt-2">Waiting for confirmation...</div>}
                  {joinConfirmed && <div className="text-xs mt-2 text-green-600">Transaction confirmed!</div>}
                  {joinError && (
                    <div className="text-xs mt-2 text-red-600">
                      Error: {(joinError as BaseError).shortMessage || joinError.message}
                    </div>
                  )}
                </form>
              </div>
            </DialogContent>
          </Dialog>

          {/* Create Session Dialog */}
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>CREATE SESSION</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create Focus Session</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Stake Amount (CELO)</Label>
                <Input
                  type="number"
                  step="0.001"
                  placeholder="0.001"
                  value={stakeAmount}
                  onChange={(e) => setStakeAmount(e.target.value)}
                />
              </div>
              
              <div>
                <Label>Max Participants</Label>
                <Input
                  type="number"
                  placeholder="10"
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(e.target.value)}
                />
              </div>
              
              <div>
                <Label>Session Duration (minutes)</Label>
                <Input
                  type="number"
                  placeholder="60"
                  value={sessionDuration}
                  onChange={(e) => setSessionDuration(e.target.value)}
                />
              </div>
              
              <div>
                <Label>Max Inactivity (seconds)</Label>
                <Input
                  type="number"
                  placeholder="300"
                  value={maxInactivity}
                  onChange={(e) => setMaxInactivity(e.target.value)}
                />
              </div>
              
              <form onSubmit={handleCreateSession}>
                <div className="flex gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCreateDialogOpen(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isCreating || isCreateConfirming || !address || !stakeAmount || !maxParticipants || !sessionDuration || !maxInactivity}
                    className="flex-1"
                  >
                    {isCreating ? "Confirming..." : isCreateConfirming ? "Processing..." : "Create Session"}
                  </Button>
                </div>
                {createHash && <div className="text-xs mt-2">Transaction: {createHash}</div>}
                {isCreateConfirming && <div className="text-xs mt-2">Waiting for confirmation...</div>}
                {createConfirmed && <div className="text-xs mt-2 text-green-600">Session created successfully!</div>}
                {createError && (
                  <div className="text-xs mt-2 text-red-600">
                    Error: {(createError as BaseError).shortMessage || createError.message}
                  </div>
                )}
              </form>
            </div>
          </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Session Tracker */}
      <UserSessionTracker />



      {/* Matched Users */}
      {matchedUsers.length > 0 && (
        <div className="space-y-3">
          <h4 className="rpg-label text-md font-medium">Farcaster Friends</h4>
          <div className="grid grid-cols-1 gap-2">
            {matchedUsers.slice(0, 3).map((user) => (
              <div key={user.fid} className="rpg-window-inner p-2">
                <p className="rpg-text text-sm">
                  <strong className="rpg-label">@{user.username}</strong> - Invite them to focus together!
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}