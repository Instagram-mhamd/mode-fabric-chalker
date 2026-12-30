package com.shulkerguard.hud;

import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import com.shulkerguard.mixin.AbstractContainerScreenAccessor;
import net.fabricmc.fabric.api.client.screen.v1.ScreenEvents;
import net.fabricmc.fabric.api.client.screen.v1.Screens;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;

import java.util.Locale;

/**
 * Adds two non-intrusive visual features to container/inventory screens:
 * 1) Shulker Finder search bar (dims non-matching slots, highlights matching shulkers/items in gold).
 * 2) Dynamic slot badges on shulker boxes (mini top-item icon + filled slot count or red scam alert).
 */
public final class ContainerOverlayController {
    private static String searchQuery = "";

    private ContainerOverlayController() {
    }

    public static void register() {
        ScreenEvents.AFTER_INIT.register(ContainerOverlayController::onScreenInit);
    }

    private static void onScreenInit(Minecraft client, Screen screen, int scaledWidth, int scaledHeight) {
        if (!(screen instanceof AbstractContainerScreen<?> containerScreen)) {
            return;
        }
        ShulkerGuardConfig config = ShulkerGuardConfig.get();
        if (!config.enableShulkerFinder && !config.enableSlotBadges) {
            return;
        }

        if (config.enableShulkerFinder) {
            AbstractContainerScreenAccessor accessor = (AbstractContainerScreenAccessor) containerScreen;
            int boxWidth = 152;
            int boxX = accessor.shulkerguard$getLeftPos() + 12;
            int boxY = Math.max(4, accessor.shulkerguard$getTopPos() - 22);

            EditBox searchBox = new EditBox(
                    client.font,
                    boxX,
                    boxY,
                    boxWidth,
                    16,
                    Component.literal(config.useArabicAlerts ? "بحث داخل الشالكرات..." : "Search shulkers...")
            );
            searchBox.setHint(Component.literal(config.useArabicAlerts ? "ابحث داخل الشالكرات..." : "Search shulkers..."));
            searchBox.setValue(searchQuery);
            searchBox.setMaxLength(48);
            searchBox.setResponder(text -> searchQuery = text);
            Screens.getWidgets(screen).add(searchBox);
        }

        ScreenEvents.afterExtract(screen).register((s, graphics, mouseX, mouseY, tickDelta) ->
                extractOverlays(client.font, containerScreen, graphics)
        );
    }

    private static void extractOverlays(
            Font font,
            AbstractContainerScreen<?> screen,
            GuiGraphicsExtractor graphics
    ) {
        ShulkerGuardConfig config = ShulkerGuardConfig.get();
        AbstractContainerScreenAccessor accessor = (AbstractContainerScreenAccessor) screen;
        int originX = accessor.shulkerguard$getLeftPos();
        int originY = accessor.shulkerguard$getTopPos();

        String normalizedQuery = config.enableShulkerFinder
                ? searchQuery.trim().toLowerCase(Locale.ROOT)
                : "";
        boolean filtering = !normalizedQuery.isEmpty();

        for (Slot slot : screen.getMenu().slots) {
            ItemStack stack = slot.getItem();
            int sx = originX + slot.x;
            int sy = originY + slot.y;

            if (filtering) {
                boolean match = ShulkerInspection.matchesSearchQuery(stack, normalizedQuery);
                if (!match) {
                    graphics.fill(sx, sy, sx + 16, sy + 16, 0xA605070C);
                    continue;
                }
                graphics.outline(sx - 1, sy - 1, 18, 18, 0xFFFACC15);
            }

            if (config.enableSlotBadges && ShulkerInspection.isShulkerBox(stack)) {
                drawShulkerBadge(font, graphics, stack, sx, sy, config.enableScamAlerts);
            }
        }
    }

    private static void drawShulkerBadge(
            Font font,
            GuiGraphicsExtractor graphics,
            ItemStack shulker,
            int sx,
            int sy,
            boolean showScamBadge
    ) {
        ShulkerInspection.InspectionResult info = ShulkerInspection.inspect(shulker);
        if (!info.hasContainerComponent()) {
            return;
        }

        if (showScamBadge && info.isSuspicious()) {
            graphics.fill(sx + 9, sy, sx + 16, sy + 8, 0xEEB91C1C);
            graphics.text(font, Component.literal("!"), sx + 11, sy, 0xFFFFFFFF, false);
            return;
        }

        if (info.filledSlots() == 0) {
            return;
        }

        if (!info.topItem().isEmpty()) {
            graphics.pose().pushMatrix();
            graphics.pose().translate(sx + 7.0F, sy + 7.0F);
            graphics.pose().scale(0.56F, 0.56F);
            graphics.item(info.topItem(), 0, 0);
            graphics.pose().popMatrix();
        }

        String countLabel = String.valueOf(info.filledSlots());
        graphics.pose().pushMatrix();
        graphics.pose().translate(sx + 0.5F, sy + 0.5F);
        graphics.pose().scale(0.65F, 0.65F);
        graphics.text(font, Component.literal(countLabel), 0, 0, 0xFFFDE68A, true);
        graphics.pose().popMatrix();
    }
}
