package com.shulkerguard.market;

import com.shulkerguard.config.ShulkerGuardConfig;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;

import java.util.HashSet;
import java.util.OptionalDouble;
import java.util.Set;

/**
 * Passively learns auction house prices while the player browses /ah normally.
 * Sends ZERO commands or extra packets to the server.
 */
public final class AuctionScanner {
    private static final int SCAN_INTERVAL_TICKS = 10;
    private static final Set<String> SEEN_LISTING_FINGERPRINTS = new HashSet<>();

    private static int tickCounter = 0;
    private static int lastScreenIdentity = 0;

    private AuctionScanner() {
    }

    public static void register() {
        ClientTickEvents.END_CLIENT_TICK.register(AuctionScanner::onClientTick);
    }

    private static void onClientTick(Minecraft mc) {
        ShulkerGuardConfig config = ShulkerGuardConfig.get();
        if (!config.enablePriceRadar || !config.autoLearnPrices) {
            return;
        }

        // Flush dirty database changes periodically so data survives crashes/disconnects
        PriceDatabase.saveIfDirty(false);

        if (mc.player == null || !(mc.screen instanceof AbstractContainerScreen<?> containerScreen)) {
            if (lastScreenIdentity != 0) {
                lastScreenIdentity = 0;
                SEEN_LISTING_FINGERPRINTS.clear();
                PriceDatabase.saveIfDirty(true);
            }
            return;
        }

        tickCounter++;
        if (tickCounter % SCAN_INTERVAL_TICKS != 0) {
            return;
        }

        if (!AuctionLoreParser.isAuctionScreenTitle(containerScreen.getTitle())) {
            return;
        }

        int screenId = System.identityHashCode(containerScreen);
        if (screenId != lastScreenIdentity) {
            lastScreenIdentity = screenId;
            SEEN_LISTING_FINGERPRINTS.clear();
        }

        String serverKey = PriceDatabase.currentServerKey();
        for (Slot slot : containerScreen.getMenu().slots) {
            // Skip player's own bottom inventory slots
            if (slot.container == mc.player.getInventory()) {
                continue;
            }

            ItemStack stack = slot.getItem();
            if (stack.isEmpty()) {
                continue;
            }

            OptionalDouble priceOpt = AuctionLoreParser.parsePrice(stack);
            if (priceOpt.isEmpty()) {
                continue;
            }

            double price = priceOpt.getAsDouble();
            String fingerprint = serverKey + "|" + slot.index + "|"
                    + PriceDatabase.buildItemKey(stack) + "|"
                    + stack.getCount() + "|"
                    + Math.round(price);

            // Prevent counting the exact same listing repeatedly while hovering on one page
            if (SEEN_LISTING_FINGERPRINTS.add(fingerprint)) {
                PriceDatabase.recordObservation(stack, price);
            }
        }
    }
}
