package com.shulkerguard.mixin;

import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import net.minecraft.world.inventory.tooltip.TooltipComponent;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

import java.util.Optional;

@Mixin(ItemStack.class)
public abstract class ItemStackTooltipImageMixin {

    @Inject(method = "getTooltipImage", at = @At("HEAD"), cancellable = true)
    private void shulkerguard$attachShulkerGrid(CallbackInfoReturnable<Optional<TooltipComponent>> cir) {
        if (!ShulkerGuardConfig.get().enableTooltipGrid) {
            return;
        }

        ItemStack stack = (ItemStack) (Object) this;
        if (!ShulkerInspection.isShulkerBox(stack)) {
            return;
        }

        ShulkerInspection.InspectionResult result = ShulkerInspection.inspect(stack);
        if (!result.hasContainerComponent() && !ShulkerGuardConfig.get().showEmptyNotice) {
            return;
        }

        cir.setReturnValue(Optional.of(result.toTooltipData()));
    }
}
