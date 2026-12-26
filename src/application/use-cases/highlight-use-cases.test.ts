import {
  FixedClock,
  InMemoryHighlightRepository,
  SequenceIdGenerator,
} from '../__test-helpers__/in-memory-adapters';
import { CreateHighlightUseCase } from './create-highlight';
import { DeleteHighlightUseCase } from './delete-highlight';
import { ListHighlightsUseCase } from './list-highlights';
import { UpdateHighlightUseCase } from './update-highlight';

describe('Highlight use cases', () => {
  it('creates, lists newest-first, updates note/color, and deletes highlights', async () => {
    const repo = new InMemoryHighlightRepository();
    const clock = new FixedClock(1_000);
    const create = new CreateHighlightUseCase(repo, new SequenceIdGenerator(), clock);
    const list = new ListHighlightsUseCase(repo);
    const update = new UpdateHighlightUseCase(repo);
    const del = new DeleteHighlightUseCase(repo);

    const first = await create.execute({
      bookId: 'book-1',
      cfiRange: 'epubcfi(/6/4!/4/2,/1:0,/1:20)',
      text: '  O cheiro de sal  ',
      note: '   ',
      color: 'amber',
      chapterTitle: 'Capítulo 4',
      pageNumber: 68,
    });

    expect(first).toEqual({
      id: 'id-1',
      bookId: 'book-1',
      cfiRange: 'epubcfi(/6/4!/4/2,/1:0,/1:20)',
      text: 'O cheiro de sal',
      note: null,
      color: 'amber',
      chapterTitle: 'Capítulo 4',
      pageNumber: 68,
      createdAt: 1_000,
    });

    clock.advance(500);
    await create.execute({
      bookId: 'book-1',
      cfiRange: 'epubcfi(/6/4!/4/4,/1:0,/1:30)',
      text: 'O caderno de capa azul',
      note: 'Lembrar deste símbolo',
      color: 'terracotta',
      chapterTitle: 'Capítulo 4',
      pageNumber: 69,
    });

    const items = await list.execute('book-1');
    expect(items.map((h) => h.id)).toEqual(['id-2', 'id-1']);

    await update.execute({ id: 'id-1', note: '  Nota adicionada  ', color: 'olive' });
    const afterUpdate = await list.execute('book-1');
    expect(afterUpdate.find((h) => h.id === 'id-1')).toMatchObject({
      note: 'Nota adicionada',
      color: 'olive',
    });

    await del.execute('id-2');
    const afterDelete = await list.execute('book-1');
    expect(afterDelete.map((h) => h.id)).toEqual(['id-1']);
  });
});
