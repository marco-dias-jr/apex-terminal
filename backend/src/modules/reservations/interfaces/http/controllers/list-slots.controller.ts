import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ListSlotsUseCase } from '../../../domain/reservation/application/use-cases/list-slots.use-case';
import { SlotPresenter } from '../presenters/slot.presenter';

@ApiTags('Slots')
@ApiBearerAuth()
@Controller('slots')
export class ListSlotsController {
  constructor(private readonly listSlotsUseCase: ListSlotsUseCase) {}

  @Get()
  @ApiOperation({ summary: 'List all active reservable terminal slots (VIP lounges, gates, hangars, ground services)' })
  @ApiOkResponse({ description: 'Active slots list' })
  async handle() {
    const result = await this.listSlotsUseCase.execute();

    return {
      slots: result.value.slots.map(SlotPresenter.toHTTP),
    };
  }
}
